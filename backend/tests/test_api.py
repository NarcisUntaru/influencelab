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


def _karate_id(client):
    return client.post("/api/graphs", json={"dataset": "karate"}).json()["graph_id"]


def test_metrics_endpoint(client):
    gid = _karate_id(client)
    body = client.get(f"/api/graphs/{gid}/metrics").json()
    assert len(body["node_ids"]) == 34
    keys = [d["key"] for d in body["definitions"]]
    assert set(keys) == set(body["values"])
    constraint = next(d for d in body["definitions"] if d["key"] == "constraint")
    assert constraint["higher_is_more_influential"] is False


def test_communities_endpoint(client):
    gid = _karate_id(client)
    r = client.post(f"/api/graphs/{gid}/communities", json={"algorithm": "louvain", "seed": 3})
    assert r.status_code == 200
    body = r.json()
    assert len(body["communities"]) == 4
    assert abs(body["modularity"] - 0.419) < 5e-4
    assert set(body["vc"]) == {str(i) for i in range(34)}


def test_communities_validation(client):
    gid = _karate_id(client)
    r = client.post(f"/api/graphs/{gid}/communities", json={"algorithm": "foo"})
    assert r.status_code == 422
    r = client.post(f"/api/graphs/{gid}/communities", json={"seed": -1})
    assert r.status_code == 422


def test_simulate_endpoint(client):
    gid = _karate_id(client)
    r = client.post(
        f"/api/graphs/{gid}/simulate",
        json={"model": "SIR", "seeds": ["33"], "beta": 0.2, "gamma": 0.3, "runs": 50, "seed": 1},
    )
    assert r.status_code == 200
    body = r.json()
    assert body["seeds"] == ["33"]
    assert body["run"]["infected_at"]["33"] == 0
    assert len(body["node_probability"]) == 34
    assert body["beta_c"] > 0


def test_simulate_validation(client):
    gid = _karate_id(client)
    r = client.post(f"/api/graphs/{gid}/simulate", json={"seeds": ["999"]})
    assert r.status_code == 400 and "inexistente" in r.json()["detail"]
    r = client.post(f"/api/graphs/{gid}/simulate", json={"seeds": ["0"], "beta": 2})
    assert r.status_code == 422


def _wait_job(client, job_id, timeout=30.0):
    import time

    end = time.time() + timeout
    while time.time() < end:
        body = client.get(f"/api/jobs/{job_id}").json()
        if body["status"] in ("done", "error", "cancelled"):
            return body
        time.sleep(0.05)
    raise AssertionError("jobul nu s-a terminat")


def test_maximize_job(client):
    gid = _karate_id(client)
    r = client.post(
        f"/api/graphs/{gid}/maximize",
        json={"k": 3, "p": 0.1, "runs": 50, "eval_runs": 100, "methods": ["greedy", "degree"]},
    )
    assert r.status_code == 200
    body = _wait_job(client, r.json()["job_id"])
    assert body["status"] == "done"
    assert [m["key"] for m in body["result"]["methods"]] == ["greedy", "degree"]
    assert len(body["result"]["methods"][0]["sigma"]) == 3


def test_maximize_validation(client):
    gid = _karate_id(client)
    assert client.post(f"/api/graphs/{gid}/maximize", json={"k": 40}).status_code == 400
    r = client.post(f"/api/graphs/{gid}/maximize", json={"methods": ["nope"]})
    assert r.status_code == 422


def test_attack_endpoint(client):
    gid = _karate_id(client)
    r = client.post(f"/api/graphs/{gid}/attack", json={"steps": 5, "random_runs": 5})
    assert r.status_code == 200
    strategies = r.json()["strategies"]
    assert {s["key"] for s in strategies} >= {"betweenness", "random"}
    assert all(len(s["curve"]) == 6 for s in strategies)
    assert next(s for s in strategies if s["key"] == "degree_adaptive")["label"]
    bad = client.post(f"/api/graphs/{gid}/attack", json={"strategies": ["nope"]})
    assert bad.status_code == 400


def test_correlation_job(client):
    gid = _karate_id(client)
    r = client.post(f"/api/graphs/{gid}/correlation", json={"runs": 50})
    body = _wait_job(client, r.json()["job_id"])
    assert body["status"] == "done"
    keys = {row["key"] for row in body["result"]["rows"]}
    assert "vc" in keys and "constraint" in keys
    label = next(row["label"] for row in body["result"]["rows"] if row["key"] == "constraint")
    assert "constrangere" in label


def test_unknown_job(client):
    assert client.get("/api/jobs/nope").status_code == 404
    assert client.delete("/api/jobs/nope").status_code == 404


def test_upload_warnings_cover_weights_duplicates_and_components(client):
    raw = b"source,target,weight\na,b,2\nb,a,1\nc,d,1\n"
    body = client.post("/api/graphs/upload", files={"file": ("w.csv", raw)}).json()
    text = " ".join(body["warnings"])
    assert "repetata" in text and "neponderat" in text and "componente" in text
