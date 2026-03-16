from fastapi import APIRouter, Query
from typing import Optional
from mahalle_takas_backend.core.constants import TURKEY_CITIES, CITY_DISTRICTS, DISTRICT_NEIGHBORHOODS

router = APIRouter(prefix="/locations", tags=["locations"])

@router.get("/cities")
def get_cities():
    return TURKEY_CITIES

@router.get("/districts")
def get_districts(city: str = Query(...)):
    return CITY_DISTRICTS.get(city, [])

@router.get("/neighborhoods")
def get_neighborhoods(district: str = Query(...)):
    return DISTRICT_NEIGHBORHOODS.get(district, [])
