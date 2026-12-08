"""Stocare in memorie a grafurilor incarcate (aplicatia este stateless, fara baza de date)."""

import threading
import uuid
from collections import OrderedDict
from dataclasses import dataclass, field
from datetime import UTC, datetime

import networkx as nx

MAX_GRAPHS = 50


@dataclass
class StoredGraph:
    id: str
    name: str
    source: str  # "dataset:<id>" sau "upload"
    graph: nx.Graph
    created_at: datetime = field(default_factory=lambda: datetime.now(UTC))
    cache: dict = field(default_factory=dict)  # rezultate calculate (layout, indicatori, ...)


class GraphStore:
    """Dictionar id -> graf, cu evacuarea celor mai vechi grafuri (LRU) peste MAX_GRAPHS."""

    def __init__(self, capacity: int = MAX_GRAPHS) -> None:
        self._items: OrderedDict[str, StoredGraph] = OrderedDict()
        self._lock = threading.Lock()
        self._capacity = capacity

    def add(self, graph: nx.Graph, name: str, source: str) -> StoredGraph:
        item = StoredGraph(id=uuid.uuid4().hex[:12], name=name, source=source, graph=graph)
        with self._lock:
            self._items[item.id] = item
            while len(self._items) > self._capacity:
                self._items.popitem(last=False)
        return item

    def get(self, graph_id: str) -> StoredGraph | None:
        with self._lock:
            item = self._items.get(graph_id)
            if item is not None:
                self._items.move_to_end(graph_id)
            return item

    def __len__(self) -> int:
        return len(self._items)


store = GraphStore()
