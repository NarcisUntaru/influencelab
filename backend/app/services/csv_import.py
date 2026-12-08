"""Importul unei retele dintr-un CSV cu lista de muchii: source,target[,weight]."""

import csv
import io

import networkx as nx

MAX_NODES = 5000
MAX_EDGES = 50000
MAX_BYTES = 5 * 1024 * 1024
MAX_ID_LENGTH = 100
HEADER_NAMES = {"source", "target", "weight", "sursa", "destinatie", "pondere", "from", "to"}


class CsvImportError(ValueError):
    """Eroare de validare, cu mesaj in romana destinat utilizatorului."""


def _is_number(x: str) -> bool:
    try:
        float(x)
    except ValueError:
        return False
    return True


def parse_edge_list(raw: bytes) -> nx.Graph:
    if len(raw) > MAX_BYTES:
        raise CsvImportError(f"Fisierul depaseste {MAX_BYTES // (1024 * 1024)} MB.")
    try:
        text = raw.decode("utf-8-sig")
    except UnicodeDecodeError as exc:
        raise CsvImportError("Fisierul nu este text UTF-8.") from exc

    sample = text[:2048]
    try:
        dialect = csv.Sniffer().sniff(sample, delimiters=",;\t")
    except csv.Error:
        dialect = csv.excel

    G = nx.Graph()
    self_loops = 0
    duplicates = 0
    weighted = False
    for lineno, row in enumerate(csv.reader(io.StringIO(text), dialect), start=1):
        row = [c.strip() for c in row]
        if not row or all(c == "" for c in row) or row[0].startswith("#"):
            continue
        # antet: nume cunoscute sau o a treia coloana care nu e numar (de ex. "weight")
        if lineno == 1 and (
            row[0].lower() in HEADER_NAMES
            or (len(row) == 3 and row[2] != "" and not _is_number(row[2]))
        ):
            continue
        if len(row) < 2 or row[0] == "" or row[1] == "":
            raise CsvImportError(
                f"Linia {lineno}: sunt necesare cel putin doua coloane (sursa, tinta)."
            )
        if len(row) > 3:
            raise CsvImportError(
                f"Linia {lineno}: prea multe coloane (maxim 3: sursa, tinta, pondere)."
            )
        u, v = row[0], row[1]
        if len(u) > MAX_ID_LENGTH or len(v) > MAX_ID_LENGTH:
            raise CsvImportError(
                f"Linia {lineno}: identificatorul unui nod depaseste {MAX_ID_LENGTH} de caractere."
            )
        if u == v:
            self_loops += 1
            continue
        w = 1.0
        if len(row) == 3 and row[2] != "":
            try:
                w = float(row[2])
            except ValueError as exc:
                raise CsvImportError(
                    f"Linia {lineno}: ponderea '{row[2]}' nu este un numar."
                ) from exc
            if w <= 0:
                raise CsvImportError(f"Linia {lineno}: ponderea trebuie sa fie pozitiva.")
            weighted = True
        if G.has_edge(u, v):
            duplicates += 1  # o muchie repetata (sau inversa) se pastreaza o singura data
        G.add_edge(u, v, weight=w)
        if G.number_of_nodes() > MAX_NODES:
            raise CsvImportError(f"Reteaua depaseste limita de {MAX_NODES} noduri.")
        if G.number_of_edges() > MAX_EDGES:
            raise CsvImportError(f"Reteaua depaseste limita de {MAX_EDGES} muchii.")

    if G.number_of_edges() == 0:
        raise CsvImportError("Fisierul nu contine nicio muchie valida.")
    G.graph["self_loops_removed"] = self_loops
    G.graph["duplicates_merged"] = duplicates
    G.graph["weighted"] = weighted
    return G
