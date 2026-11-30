def test_listing_create_price_change_and_duplicate_open_rejection(client):
    owner_id = client.get("/api/v1/clients?page_size=1").json()["items"][0]["client_id"]
    district_id = client.get("/api/v1/districts").json()[0]["district_id"]
    agents = client.get("/api/v1/agents?is_active=true&page_size=1").json()["items"]
    agent_id = agents[0]["agent_id"]

    prop = client.post(
        "/api/v1/properties",
        json={
            "owner_id": owner_id,
            "district_id": district_id,
            "street_address": "99 Listing Test St",
            "area_sqm": "100.00",
            "property_type": "APARTMENT",
            "apartment": {"floor_no": 3, "total_floors": 9, "room_count": 3},
        },
    ).json()

    l_resp = client.post(
        "/api/v1/listings",
        json={
            "property_id": prop["property_id"],
            "agent_id": agent_id,
            "listing_type": "SALE",
            "asking_price": "250000.00",
        },
    )
    assert l_resp.status_code == 201
    listing = l_resp.json()
    assert listing["status"] == "ACTIVE"

    # BR3: second open listing on same property must fail with 409
    dup_resp = client.post(
        "/api/v1/listings",
        json={
            "property_id": prop["property_id"],
            "agent_id": agent_id,
            "listing_type": "RENT",
            "asking_price": "1200.00",
        },
    )
    assert dup_resp.status_code == 409
    assert dup_resp.json()["error"]["constraint"] == "uq_listing_one_open_per_property"

    # FR4: price change records exactly 1 history row
    p_resp = client.patch(
        f"/api/v1/listings/{listing['listing_id']}/price",
        json={"asking_price": "240000.00"},
    )
    assert p_resp.status_code == 200
    hist = client.get(f"/api/v1/listings/{listing['listing_id']}/price-history").json()
    assert len(hist) == 1
    assert float(hist[0]["old_price"]) == 250000.00
    assert float(hist[0]["new_price"]) == 240000.00
