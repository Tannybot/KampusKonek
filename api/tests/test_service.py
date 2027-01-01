from itertools import pairwise

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.pool import StaticPool

from api import main
from api.navigation import GRAPH, LAYOUT, NODES, find_route, visible


@pytest.fixture
def client(monkeypatch):
    db = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    monkeypatch.setattr(main, "engine", db)
    monkeypatch.setenv("KAMPUS_ADMIN_TOKEN", "unit-test")
    with TestClient(main.app) as c:
        yield c


def test_route(client):
    res = client.post(
        "/route", json={"origin": LAYOUT["spawn"], "destination": "library"}
    )
    assert res.json()["path"][-1] == [-4.5, -1.5]
    for p in ([700, 1], [-4, -20], [49, -70]):
        assert (
            client.post(
                "/route", json={"origin": p, "destination": "ronie"}
            ).status_code
            == 422
        )
    assert (
        client.post("/route", json={"origin": [0, 3], "destination": "xxx"}).status_code
        == 404
    )


def test_all_pairs():
    for pos in NODES:
        for key, target in LAYOUT["targets"].items():
            path = find_route(pos, key)
            assert path[-1] == NODES[target]
            assert all(visible(a, b) for a, b in pairwise(path))


def test_route_preserves_shared_graph():
    edges = dict(GRAPH.edges.items())
    nodes = set(GRAPH)
    for origin in (NODES[0], (-0.45, 68), (19, 25.45)):
        assert (
            find_route(origin, "registrar")[-1] == NODES[LAYOUT["targets"]["registrar"]]
        )
    assert set(GRAPH) == nodes
    assert dict(GRAPH.edges.items()) == edges


def test_missing_content(client, monkeypatch):
    monkeypatch.setattr(main, "CONTENT_ID", -1)
    assert not client.get("/health").json()["ready"]
    assert client.get("/content").status_code == 503
    assert client.get("/admin").status_code == 401
    headers = {"Authorization": "Bearer unit-test"}
    assert client.get("/admin", headers=headers).status_code == 503


def test_edit(client, monkeypatch):
    headers = {"Authorization": "Bearer unit-test"}
    assert client.get("/health").json()["ready"]
    data = client.get("/content").json()
    assert client.put("/content", json=data).status_code == 401
    assert client.get("/admin", headers=headers).json() == data
    data["places"][0]["name"] = "Sam"
    data["articles"][0]["detail"] = "Welcome to SNSU"
    assert client.put("/content", headers=headers, json=data).json()["revision"] == 2
    updated = client.get("/content").json()
    assert updated["places"][0]["name"] == "Sam"
    assert updated["articles"][0]["detail"] == "Welcome to SNSU"
    assert client.put("/content", headers=headers, json=data).status_code == 409
    data["missions"][0]["steps"] = ["invalid"]
    assert client.put("/content", headers=headers, json=data).status_code == 422
    monkeypatch.delenv("KAMPUS_ADMIN_TOKEN")
    assert client.get("/admin", headers=headers).status_code == 503


def test_near_wall():
    # A point just outside the upper-left corner of the library.
    start = (-11.45, -40.2)
    assert visible(start, (-12, -41))
    assert not visible(start, (3, -1))
