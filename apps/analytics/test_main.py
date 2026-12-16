from fastapi.testclient import TestClient
from main import app
client = TestClient(app)

def test_health():
    assert client.get("/health").json()["status"] == "ok"

def test_portfolio_metrics():
    response = client.post("/analytics/portfolio", json={
        "total_units": 10, "occupied_units": 8, "monthly_rent_collected": 80000,
        "annual_operating_cost": 120000, "annual_maintenance_cost": 12000,
        "property_value": 10000000, "monthly_rent_potential": 100000
    })
    assert response.status_code == 200
    assert response.json()["occupancy_percent"] == 80

def test_rejects_impossible_occupancy():
    response = client.post("/analytics/portfolio", json={
        "total_units": 2, "occupied_units": 3, "monthly_rent_collected": 1,
        "annual_operating_cost": 0, "annual_maintenance_cost": 0,
        "property_value": 10, "monthly_rent_potential": 1
    })
    assert response.status_code == 422

def test_nearby_search():
    response = client.post("/search/nearby", json={
        "latitude": 23.25, "longitude": 77.41, "radius_km": 10,
        "properties": [{"id":"p1","name":"Sample","latitude":23.25,"longitude":77.41,"monthly_rent":12000}]
    })
    assert response.status_code == 200
    assert response.json()["count"] == 1
