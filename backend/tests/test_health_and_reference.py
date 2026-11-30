def test_health(client):
    resp = client.get("/api/v1/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"
    assert data["schema"] == "realestate"
    assert data["table_count"] == 19


def test_reference_lists_and_crud(client):
    cities = client.get("/api/v1/cities").json()
    assert len(cities) >= 5

    districts = client.get("/api/v1/districts").json()
    assert len(districts) >= 20

    amenities = client.get("/api/v1/amenities").json()
    assert len(amenities) >= 12

    offices = client.get("/api/v1/offices").json()
    assert len(offices) >= 6

    # Create + update + delete city inside rolled-back txn
    c_resp = client.post("/api/v1/cities", json={"name": "TestCity_999"})
    assert c_resp.status_code == 201
    cid = c_resp.json()["city_id"]

    u_resp = client.patch(f"/api/v1/cities/{cid}", json={"name": "TestCity_999_Updated"})
    assert u_resp.status_code == 200
    assert u_resp.json()["name"] == "TestCity_999_Updated"

    d_resp = client.delete(f"/api/v1/cities/{cid}")
    assert d_resp.status_code == 204


def test_delete_referenced_city_returns_409(client):
    cities = client.get("/api/v1/cities").json()
    baku = next(c for c in cities if c["district_count"] > 0)
    resp = client.delete(f"/api/v1/cities/{baku['city_id']}")
    assert resp.status_code == 409
    assert resp.json()["error"]["code"] == "FOREIGN_KEY_RESTRICT"
