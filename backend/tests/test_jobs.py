import threading
import time

from app.jobs import JobManager


def _wait(manager, job_id, timeout=5.0):
    end = time.time() + timeout
    while time.time() < end:
        job = manager.get(job_id)
        if job.status in ("done", "error", "cancelled"):
            return job
        time.sleep(0.01)
    raise AssertionError("jobul nu s-a terminat")


def test_job_runs_and_reports_progress():
    m = JobManager(workers=1)

    def work(report):
        for i in range(5):
            report(i / 5, f"pasul {i}")
        return {"ok": True}

    job = _wait(m, m.submit("test", work).id)
    assert job.status == "done" and job.result == {"ok": True} and job.progress == 1.0


def test_job_errors_are_captured():
    m = JobManager(workers=1)

    def bad(report):
        raise ValueError("mesaj pentru utilizator")

    job = _wait(m, m.submit("test", bad).id)
    assert job.status == "error" and job.error == "mesaj pentru utilizator"


def test_job_can_be_cancelled():
    m = JobManager(workers=1)
    started = threading.Event()

    def slow(report):
        started.set()
        while True:
            report(0.5)
            time.sleep(0.01)

    job = m.submit("test", slow)
    started.wait(2)
    m.cancel(job.id)
    assert _wait(m, job.id).status == "cancelled"
