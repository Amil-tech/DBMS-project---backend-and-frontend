def test_atomic_sale_acceptance_and_payment_recording(client):
    clients = client.get("/api/v1/clients?page_size=3").json()["items"]
    owner_id, buyer1_id, buyer2_id = clients[0]["client_id"], clients[1]["client_id"], clients[2]["client_id"]
    district_id = client.get("/api/v1/districts").json()[0]["district_id"]
    agent = client.get("/api/v1/agents?is_active=true&page_size=1").json()["items"][0]

    prop = client.post(
        "/api/v1/properties",
        json={
            "owner_id": owner_id,
            "district_id": district_id,
            "street_address": "101 Atomic Sale Blvd",
            "area_sqm": "100.00",
            "property_type": "APARTMENT",
            "apartment": {"floor_no": 4, "total_floors": 10, "room_count": 3},
        },
    ).json()

    listing = client.post(
        "/api/v1/listings",
        json={
            "property_id": prop["property_id"],
            "agent_id": agent["agent_id"],
            "listing_type": "SALE",
            "asking_price": "200000.00",
        },
    ).json()

    offer1 = client.post(
        "/api/v1/offers",
        json={"listing_id": listing["listing_id"], "client_id": buyer1_id, "amount": "190000.00"},
    ).json()
    offer2 = client.post(
        "/api/v1/offers",
        json={"listing_id": listing["listing_id"], "client_id": buyer2_id, "amount": "195000.00"},
    ).json()

    accept_resp = client.post(f"/api/v1/offers/{offer2['offer_id']}/accept")
    assert accept_resp.status_code == 200
    res = accept_resp.json()
    assert res["offer"]["status"] == "ACCEPTED"
    assert res["listing_status"] == "CLOSED"
    assert res["new_owner_id"] == buyer2_id
    assert len(res["payments"]) == 2
    assert float(res["payments"][0]["amount"]) + float(res["payments"][1]["amount"]) == 195000.00

    # Sibling offer1 must be REJECTED
    offers = client.get(f"/api/v1/offers?listing_id={listing['listing_id']}").json()["items"]
    o1_status = next(o["status"] for o in offers if o["offer_id"] == offer1["offer_id"])
    assert o1_status == "REJECTED"

    # Record installment 1
    pay_resp = client.post(
        f"/api/v1/payments/{res['contract_id']}/1/record",
        json={"method": "BANK_TRANSFER"},
    )
    assert pay_resp.status_code == 200
    assert pay_resp.json()["status"] == "PAID"

    # Double recording must fail with 409
    dup_pay = client.post(
        f"/api/v1/payments/{res['contract_id']}/1/record",
        json={"method": "CASH"},
    )
    assert dup_pay.status_code == 409


def test_atomic_lease_creation(client):
    clients = client.get("/api/v1/clients?page_size=2").json()["items"]
    owner_id, tenant_id = clients[0]["client_id"], clients[1]["client_id"]
    district_id = client.get("/api/v1/districts").json()[0]["district_id"]
    agent_id = client.get("/api/v1/agents?is_active=true&page_size=1").json()["items"][0]["agent_id"]

    prop = client.post(
        "/api/v1/properties",
        json={
            "owner_id": owner_id,
            "district_id": district_id,
            "street_address": "202 Atomic Lease St",
            "area_sqm": "75.00",
            "property_type": "APARTMENT",
            "apartment": {"floor_no": 2, "total_floors": 5, "room_count": 2},
        },
    ).json()

    listing = client.post(
        "/api/v1/listings",
        json={
            "property_id": prop["property_id"],
            "agent_id": agent_id,
            "listing_type": "RENT",
            "asking_price": "900.00",
            "listed_date": "2026-11-01",
        },
    ).json()

    lease_resp = client.post(
        "/api/v1/contracts/leases",
        json={
            "listing_id": listing["listing_id"],
            "client_id": tenant_id,
            "start_date": "2026-12-01",
            "duration_months": 12,
            "monthly_rent": "850.00",
            "signed_date": "2026-11-20",
        },
    )
    assert lease_resp.status_code == 201
    lease = lease_resp.json()
    assert lease["contract_type"] == "LEASE"
    assert lease["lease_detail"]["end_date"] == "2027-11-30"
    assert float(lease["lease_detail"]["deposit_amount"]) == 850.00
    assert len(lease["payments"]) == 12
