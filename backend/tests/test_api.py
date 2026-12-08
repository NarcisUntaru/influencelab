def test_health(client):
    assert client.get("/api/health").json() == {"status": "ok"}


def test_list_datasets(client):
    ids = [d["id"] for d in client.get("/api/datasets").json()]
    assert ids == ["karate", "lesmis", "florentine"]


def test_create_and_fetch_karate(client):
    r = client.post("/api/graphs", json={"dataset": "karate"})
    assert r.status_code == 200
    body = r.json()
    assert body["stats"]["n"] == 34 and body["stats"]["m"] == 78

    g = client.get(f"/api/graphs/{body['graph_id']}").json()
    assert len(g["nodes"]) == 34 and len(g["edges"]) == 78
    xs = [n["x"] for n in g["nodes"]]
    assert 0 <= min(xs) and max(xs) <= 1000
    assert {n["id"] for n in g["nodes"]} == {str(i) for i in range(34)}


def test_layout_is_reproducible(client):
    a = client.post("/api/graphs", json={"dataset": "lesmis"}).json()["graph_id"]
    b = client.post("/api/graphs", json={"dataset": "lesmis"}).json()["graph_id"]
    na = client.get(f"/api/graphs/{a}").json()["nodes"]
    nb = client.get(f"/api/graphs/{b}").json()["nodes"]
    assert na == nb


def test_unknown_dataset_and_graph(client):
    assert client.post("/api/graphs", json={"dataset": "nope"}).status_code == 404
    r = client.get("/api/graphs/doesnotexist")
    assert r.status_code == 404 and "nu exista" in r.json()["detail"]


def test_upload_csv(client):
    files = {"file": ("mic.csv", b"source,target\nana,bogdan\nbogdan,cristi\ncristi,cristi\n")}
    r = client.post("/api/graphs/upload", files=files)
    assert r.status_code == 200
    body = r.json()
    assert body["name"] == "mic.csv"
    assert body["stats"]["n"] == 3
    assert body["warnings"]


def test_upload_invalid_csv_returns_400(client):
    r = client.post("/api/graphs/upload", files={"file": ("x.csv", b"doar_o_coloana\n")})
    assert r.status_code == 400
    assert "Linia 1" in r.json()["detail"]
