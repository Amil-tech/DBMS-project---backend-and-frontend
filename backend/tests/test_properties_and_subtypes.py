def test_create_all_three_property_subtypes_and_lock_type(client):
    owner_id = client.get("/api/v1/clients?page_size=1").json()["items"][0]["client_id"]
    district_id = client.get("/api/v1/districts").json()[0]["district_id"]
    amenities = client.get("/api/v1/amenities").json()
    amenity_ids = [amenities[0]["amenity_id"], amenities[1]["amenity_id"]]

    # 1. Apartment
    apt_resp = client.post(
        "/api/v1/properties",
        json={
            "owner_id": owner_id,
            "district_id": district_id,
            "street_address": "10 Test Apt St",
            "area_sqm": "85.50",
            "year_built": 2020,
            "property_type": "APARTMENT",
            "apartment": {"floor_no": 5, "total_floors": 12, "room_count": 3},
            "amenity_ids": amenity_ids,
        },
    )
    assert apt_resp.status_code == 201
    apt = apt_resp.json()
    assert apt["property_type"] == "APARTMENT"
    assert apt["apartment"]["floor_no"] == 5
    assert len(apt["amenities"]) == 2

    # Attempting to mutate property_type fails (BR2 / trg_property_type_locked)
    lock_resp = client.patch(
        f"/api/v1/properties/{apt['property_id']}",
        json={"property_type": "HOUSE"},
    )
    assert lock_resp.status_code == 400

    # 2. House
    house_resp = client.post(
        "/api/v1/properties",
        json={
            "owner_id": owner_id,
            "district_id": district_id,
            "street_address": "22 Test Villa Rd",
            "area_sqm": "210.00",
            "year_built": 2019,
            "property_type": "HOUSE",
            "house": {"land_area_sqm": "450.00", "floor_count": 2, "room_count": 5},
            "amenity_ids": [],
        },
    )
    assert house_resp.status_code == 201
    assert house_resp.json()["house"]["floor_count"] == 2

    # 3. Commercial
    comm_resp = client.post(
        "/api/v1/properties",
        json={
            "owner_id": owner_id,
            "district_id": district_id,
            "street_address": "88 Business Ave",
            "area_sqm": "320.00",
            "property_type": "COMMERCIAL",
            "commercial_property": {"usage_type": "OFFICE", "parking_spaces": 6},
            "amenity_ids": [amenity_ids[0]],
        },
    )
    assert comm_resp.status_code == 201
    assert comm_resp.json()["commercial_property"]["usage_type"] == "OFFICE"


def test_apartment_floor_above_total_rejected(client):
    owner_id = client.get("/api/v1/clients?page_size=1").json()["items"][0]["client_id"]
    district_id = client.get("/api/v1/districts").json()[0]["district_id"]

    resp = client.post(
        "/api/v1/properties",
        json={
            "owner_id": owner_id,
            "district_id": district_id,
            "street_address": "Bad Floor St",
            "area_sqm": "60.00",
            "property_type": "APARTMENT",
            "apartment": {"floor_no": 15, "total_floors": 10, "room_count": 2},
        },
    )
    assert resp.status_code == 422
