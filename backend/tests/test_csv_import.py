import pytest

from app.services.csv_import import MAX_NODES, CsvImportError, parse_edge_list


def test_header_and_weights():
    G = parse_edge_list(b"source,target,weight\na,b,2\nb,c,1.5\n")
    assert G.number_of_nodes() == 3
    assert G["a"]["b"]["weight"] == 2.0
    assert G.graph["weighted"]


def test_semicolon_and_self_loops():
    G = parse_edge_list(b"1;2\n2;2\n2;3\n")
    assert G.number_of_edges() == 2
    assert G.graph["self_loops_removed"] == 1


@pytest.mark.parametrize(
    "raw, fragment",
    [
        (b"", "nicio muchie"),
        (b"a\n", "doua coloane"),
        (b"a,b,1\nc,d,x\n", "Linia 2: ponderea"),
        (b"a,b,-1\n", "pozitiva"),
        (b"a,b,1,2\n", "prea multe"),
        (b"\xff\xfe\x00", "UTF-8"),
    ],
)
def test_invalid_inputs_have_clear_messages(raw, fragment):
    with pytest.raises(CsvImportError, match=fragment):
        parse_edge_list(raw)


def test_node_limit():
    raw = "\n".join(f"{i},{i + 1}" for i in range(MAX_NODES + 1)).encode()
    with pytest.raises(CsvImportError, match="noduri"):
        parse_edge_list(raw)


def test_duplicate_and_reversed_edges_are_merged():
    G = parse_edge_list(b"a,b\nb,a\na,b\nb,c\n")
    assert G.number_of_edges() == 2
    assert G.graph["duplicates_merged"] == 2


def test_unknown_header_with_text_weight_column_is_skipped():
    G = parse_edge_list(b"from_id,to_id,strength\n1,2,0.5\n")
    assert set(G.nodes()) == {"1", "2"}


def test_bom_quotes_and_tabs():
    G = parse_edge_list('﻿"Ana Maria"\t"Ion"\nIon\tVasile\n'.encode())
    assert set(G.nodes()) == {"Ana Maria", "Ion", "Vasile"}


def test_overlong_node_id_is_rejected():
    with pytest.raises(CsvImportError, match="caractere"):
        parse_edge_list(("x" * 101 + ",b\n").encode())
