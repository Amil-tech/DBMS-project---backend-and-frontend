export interface City {
  city_id: number;
  name: string;
  district_count: number;
}

export interface District {
  district_id: number;
  city_id: number;
  name: string;
  city_name?: string | null;
}

export interface Amenity {
  amenity_id: number;
  name: string;
}

export interface Office {
  office_id: number;
  name: string;
  street_address: string;
  district_id: number;
  phone: string;
  district_name?: string | null;
  city_name?: string | null;
  active_agent_count: number;
}
