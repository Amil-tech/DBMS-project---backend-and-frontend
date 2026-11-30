from datetime import date
from decimal import Decimal
from typing import Optional

from pydantic import BaseModel


class DashboardSummaryOut(BaseModel):
    year: int
    open_sale_listings: int
    open_rent_listings: int
    total_open_listings: int
    sales_count: int
    sales_volume: Decimal
    sales_commission: Decimal
    active_leases_count: int
    overdue_payments_count: int
    overdue_payments_amount: Decimal
    scheduled_viewings_count: int


class SalesVolumeOut(BaseModel):
    period: str
    sales_count: int
    total_volume: Decimal
    total_commission: Decimal


class DistrictPriceStatsOut(BaseModel):
    city_name: str
    district_name: str
    sales_count: int
    avg_price_per_sqm: Decimal


class OfficeTopAgentOut(BaseModel):
    office_id: int
    office_name: str
    agent_id: int
    agent_name: str
    sales_count: int
    sales_volume: Decimal
    rank_in_office: int


class OverpricedListingOut(BaseModel):
    listing_id: int
    property_id: int
    street_address: str
    district_name: str
    city_name: str
    area_sqm: Decimal
    asking_price: Decimal
    price_per_sqm: Decimal
    district_avg_price_per_sqm: Decimal
    premium_pct: Decimal


class NoViewingListingOut(BaseModel):
    listing_id: int
    property_id: int
    listing_type: str
    asking_price: Decimal
    listed_date: date
    days_listed: int
    street_address: str
    district_name: str
    city_name: str
    agent_name: str
