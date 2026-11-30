export interface Client {
  client_id: number;
  fin_code: string;
  first_name: string;
  last_name: string;
  email: string | null;
  phone: string;
  registered_at: string;
  owned_properties_count: number;
  offers_count: number;
  contracts_count: number;
}

export interface ClientDetail extends Client {
  owned_properties: Array<{
    property_id: number;
    street_address: string;
    district_name: string;
    city_name: string;
    area_sqm: string;
    property_type: string;
  }>;
  viewings: Array<{
    viewing_id: number;
    listing_id: number;
    street_address: string;
    agent_name: string;
    scheduled_at: string;
    status: string;
    rating: number | null;
  }>;
  offers: Array<{
    offer_id: number;
    listing_id: number;
    street_address: string;
    amount: string;
    offer_date: string;
    status: string;
  }>;
  contracts: Array<{
    contract_id: number;
    listing_id: number;
    street_address: string;
    contract_type: string;
    signed_date: string;
  }>;
}
