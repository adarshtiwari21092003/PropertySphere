from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from math import radians, sin, cos, sqrt, atan2
from typing import Optional

app = FastAPI(title="PropertySphere Analytics & Geo Search", version="1.0.0")

class PortfolioInput(BaseModel):
    total_units: int = Field(ge=0)
    occupied_units: int = Field(ge=0)
    monthly_rent_collected: float = Field(ge=0)
    annual_operating_cost: float = Field(ge=0)
    annual_maintenance_cost: float = Field(ge=0)
    property_value: float = Field(gt=0)
    monthly_rent_potential: float = Field(ge=0)

class GeoProperty(BaseModel):
    id: str
    name: str
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    monthly_rent: float = Field(ge=0)

class GeoSearch(BaseModel):
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    radius_km: float = Field(gt=0, le=500)
    properties: list[GeoProperty]

def distance_km(lat1, lon1, lat2, lon2):
    earth = 6371.0
    dlat, dlon = radians(lat2-lat1), radians(lon2-lon1)
    a = sin(dlat/2)**2 + cos(radians(lat1))*cos(radians(lat2))*sin(dlon/2)**2
    return earth * 2 * atan2(sqrt(a), sqrt(1-a))

@app.get("/health")
def health():
    return {"status": "ok", "service": "propertysphere-analytics"}

@app.post("/analytics/portfolio")
def portfolio(data: PortfolioInput):
    if data.occupied_units > data.total_units:
        raise HTTPException(422, "Occupied units cannot exceed total units")
    occupancy = (data.occupied_units / data.total_units * 100) if data.total_units else 0
    annual_rent = data.monthly_rent_collected * 12
    net_income = annual_rent - data.annual_operating_cost
    return {
        "occupancy_percent": round(occupancy, 2),
        "annualized_rent": round(annual_rent, 2),
        "net_operating_income": round(net_income, 2),
        "rental_yield_percent": round(net_income / data.property_value * 100, 2),
        "maintenance_cost_percent_of_rent": round(data.annual_maintenance_cost / annual_rent * 100, 2) if annual_rent else 0,
        "estimated_monthly_arrears": round(max(0, data.monthly_rent_potential-data.monthly_rent_collected), 2),
        "assumptions": ["Annualized rent uses the supplied monthly collection multiplied by 12.", "Yield is net operating income divided by supplied property value; it is an indicative metric, not a valuation."]
    }

@app.post("/search/nearby")
def nearby(data: GeoSearch):
    matches = []
    for item in data.properties:
        distance = distance_km(data.latitude, data.longitude, item.latitude, item.longitude)
        if distance <= data.radius_km:
            matches.append({**item.model_dump(), "distance_km": round(distance, 2)})
    return {"data": sorted(matches, key=lambda x: x["distance_km"]), "count": len(matches), "method": "Haversine distance approximation"}
