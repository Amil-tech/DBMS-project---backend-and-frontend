def test_analytics_and_reporting_endpoints(client):
    dash = client.get("/api/v1/analytics/dashboard")
    assert dash.status_code == 200
    assert dash.json()["total_open_listings"] > 0

    sales = client.get("/api/v1/analytics/sales-summary?group_by=year")
    assert sales.status_code == 200
    assert len(sales.json()) >= 1

    districts = client.get("/api/v1/analytics/district-prices?min_sales=50")
    assert districts.status_code == 200
    assert len(districts.json()) >= 1

    top_agents = client.get("/api/v1/analytics/office-top-agents?year=2025&top_n=3")
    assert top_agents.status_code == 200
    assert len(top_agents.json()) >= 1

    overpriced = client.get("/api/v1/analytics/overpriced-listings?threshold_pct=30&limit=10")
    assert overpriced.status_code == 200

    no_viewings = client.get("/api/v1/analytics/no-viewing-listings?page=1&page_size=5")
    assert no_viewings.status_code == 200

    hierarchy = client.get("/api/v1/agents/hierarchy")
    assert hierarchy.status_code == 200
    assert len(hierarchy.json()) >= 1

    perf = client.get("/api/v1/agents/performance")
    assert perf.status_code == 200
    assert len(perf.json()) == 40

    overdue = client.get("/api/v1/payments/overdue?page=1&page_size=5")
    assert overdue.status_code == 200
    assert overdue.json()["total_overdue_count"] > 0

    debtors = client.get("/api/v1/payments/overdue/debtors?limit=5")
    assert debtors.status_code == 200
    assert len(debtors.json()) == 5


def test_constraint_validations(client):
    # Invalid FIN code
    bad_fin = client.post(
        "/api/v1/clients",
        json={
            "fin_code": "123",
            "first_name": "Test",
            "last_name": "User",
            "phone": "+994 50 1112233",
        },
    )
    assert bad_fin.status_code == 422

    # Self-manager agent rejected
    agent = client.get("/api/v1/agents?page_size=1").json()["items"][0]
    self_mgr = client.patch(
        f"/api/v1/agents/{agent['agent_id']}",
        json={"manager_id": agent["agent_id"]},
    )
    assert self_mgr.status_code == 422
