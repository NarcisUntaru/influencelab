"""Joburi asincrone in memorie (pentru calcule lungi: Greedy, corelatia Kendall).

Clientul porneste jobul, primeste un ID si interogeaza periodic starea (polling).
Functia jobului primeste `report(progress, message)`; daca jobul a fost anulat,
`report` arunca `JobCancelled`, iar calculul se opreste la urmatorul raport.
"""

import threading
import uuid
from collections import OrderedDict
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass, field
from datetime import UTC, datetime
from typing import Any

MAX_JOBS = 100
WORKERS = 2


class JobCancelled(Exception):
    pass


Report = Callable[[float, str | None], None]


@dataclass
class Job:
    id: str
    kind: str
    status: str = "pending"  # pending | running | done | error | cancelled
    progress: float = 0.0
    message: str | None = None
    result: Any = None
    error: str | None = None
    created_at: datetime = field(default_factory=lambda: datetime.now(UTC))
    cancel_event: threading.Event = field(default_factory=threading.Event, repr=False)


class JobManager:
    def __init__(self, workers: int = WORKERS, capacity: int = MAX_JOBS) -> None:
        self._executor = ThreadPoolExecutor(max_workers=workers, thread_name_prefix="job")
        self._jobs: OrderedDict[str, Job] = OrderedDict()
        self._lock = threading.Lock()
        self._capacity = capacity

    def submit(self, kind: str, fn: Callable[[Report], Any]) -> Job:
        job = Job(id=uuid.uuid4().hex[:12], kind=kind)
        with self._lock:
            self._jobs[job.id] = job
            # pastreaza doar ultimele joburi terminate
            while len(self._jobs) > self._capacity:
                oldest = next(iter(self._jobs.values()))
                if oldest.status in ("pending", "running"):
                    break
                self._jobs.popitem(last=False)

        def report(progress: float, message: str | None = None) -> None:
            if job.cancel_event.is_set():
                raise JobCancelled
            job.progress = max(0.0, min(1.0, progress))
            if message is not None:
                job.message = message

        def run() -> None:
            if job.cancel_event.is_set():
                job.status = "cancelled"
                return
            job.status = "running"
            try:
                job.result = fn(report)
                job.progress = 1.0
                job.status = "done"
            except JobCancelled:
                job.status = "cancelled"
            except ValueError as exc:  # erori de validare, cu mesaj pentru utilizator
                job.error = str(exc)
                job.status = "error"
            except Exception as exc:  # noqa: BLE001 - jobul nu trebuie sa omoare serverul
                job.error = f"Eroare interna: {exc}"
                job.status = "error"

        self._executor.submit(run)
        return job

    def get(self, job_id: str) -> Job | None:
        with self._lock:
            return self._jobs.get(job_id)

    def cancel(self, job_id: str) -> Job | None:
        job = self.get(job_id)
        if job is not None:
            job.cancel_event.set()
            if job.status == "pending":
                job.status = "cancelled"
        return job


jobs = JobManager()
