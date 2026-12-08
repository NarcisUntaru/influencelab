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
        (b"a,b,x\n", "nu este un numar"),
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
