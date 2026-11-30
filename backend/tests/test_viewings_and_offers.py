def test_viewing_and_offer_business_rules(client):
    clients = client.get("/api/v1/clients?page_size=2").json()["items"]
    owner_id = clients[0]["client_id"]
    buyer_id = clients[1]["client_id"]
    district_id = client.get("/api/v1/districts").json()[0]["district_id"]
    agent_id = client.get("/api/v1/agents?is_active=true&page_size=1").json()["items"][0]["agent_id"]

    prop = client.post(
        "/api/v1/properties",
        json={
            "owner_id": owner_id,
            "district_id": district_id,
            "street_address": "55 Offer Viewing St",
            "area_sqm": "120.00",
            "property_type": "HOUSE",
            "house": {"land_area_sqm": "300.00", "floor_count": 2, "room_count": 4},
        },
    ).json()

    sale_listing = client.post(
        "/api/v1/listings",
        json={
            "property_id": prop["property_id"],
            "agent_id": agent_id,
            "listing_type": "SALE",
            "asking_price": "300000.00",
        },
    ).json()

    # Schedule viewing
    v_resp = client.post(
        "/api/v1/viewings",
        json={
            "listing_id": sale_listing["listing_id"],
            "client_id": buyer_id,
            "agent_id": agent_id,
            "scheduled_at": "2026-12-10T14:00:00",
        },
    )
    assert v_resp.status_code == 201
    vid = v_resp.json()["viewing_id"]

    # BR6: rating while SCHEDULED fails
    bad_rate = client.patch(f"/api/v1/viewings/{vid}", json={"rating": 5})
    assert bad_rate.status_code == 422

    # Mark DONE + rating 5 succeeds
    ok_rate = client.patch(f"/api/v1/viewings/{vid}", json={"status": "DONE", "rating": 5})
    assert ok_rate.status_code == 200
    assert ok_rate.json()["rating"] == 5

    # BR7: owner making offer fails
    owner_offer = client.post(
        "/api/v1/offers",
        json={"listing_id": sale_listing["listing_id"], "client_id": owner_id, "amount": "280000.00"},
    )
    assert owner_offer.status_code == 400

    # Valid buyer offer succeeds and transitions listing to UNDER_OFFER
    buyer_offer = client.post(
        "/api/v1/offers",
        json={"listing_id": sale_listing["listing_id"], "client_id": buyer_id, "amount": "290000.00"},
    )
    assert buyer_offer.status_code == 201
    detail = client.get(f"/api/v1/listings/{sale_listing['listing_id']}").json()
    assert detail["status"] == "UNDER_OFFER"
