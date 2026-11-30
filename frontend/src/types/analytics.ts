export interface DashboardSummary {
  year: number;
  open_sale_listings: number;
  open_rent_listings: number;
  total_open_listings: number;
  sales_count: number;
  sales_volume: string;
  sales_commission: string;
  active_leases_count: number;
  overdue_payments_count: number;
  overdue_payments_amount: string;
  scheduled_viewings_count: number;
}

export interface SalesVolume {
  period: string;
  sales_count: number;
  total_volume: string;
  total_commission: string;
}

export interface DistrictPriceStats {
  city_name: string;
  district_name: string;
  sales_count: number;
  avg_price_per_sqm: string;
}

export interface OfficeTopAgent {
  office_id: number;
  office_name: string;
  agent_id: number;
  agent_name: string;
  sales_count: number;
  sales_volume: string;
  rank_in_office: number;
}

export interface OverpricedListing {
  listing_id: number;
  property_id: number;
  street_address: string;
  district_name: string;
  city_name: string;
  area_sqm: string;
  asking_price: string;
  price_per_sqm: string;
  district_avg_price_per_sqm: string;
  premium_pct: string;
}

export interface NoViewingListing {
  listing_id: number;
  property_id: number;
  listing_type: string;
  asking_price: string;
  listed_date: string;
  days_listed: number;
  street_address: string;
  district_name: string;
  city_name: string;
  agent_name: string;
}
