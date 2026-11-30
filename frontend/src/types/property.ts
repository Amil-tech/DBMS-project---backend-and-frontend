import { CommercialUsageType, PropertyType } from "./common";
import { Amenity } from "./reference";

export interface ApartmentSpec {
  floor_no: number;
  total_floors: number;
  room_count: number;
}

export interface HouseSpec {
  land_area_sqm: string | number;
  floor_count: number;
  room_count: number;
}

export interface CommercialSpec {
  usage_type: CommercialUsageType;
  parking_spaces: number;
}

export interface Property {
  property_id: number;
  owner_id: number;
  owner_name?: string | null;
  owner_fin?: string | null;
  district_id: number;
  district_name?: string | null;
  city_id?: number | null;
  city_name?: string | null;
  street_address: string;
  area_sqm: string;
  year_built: number | null;
  property_type: PropertyType;
  apartment?: ApartmentSpec | null;
  house?: HouseSpec | null;
  commercial_property?: CommercialSpec | null;
  amenities: Amenity[];
  has_open_listing: boolean;
  open_listing_id: number | null;
}

export interface PropertyListingHistoryItem {
  listing_id: number;
  listing_type: string;
  asking_price: string;
  listed_date: string;
  status: string;
  closed_date: string | null;
  agent_id: number;
  agent_name: string;
}

export interface PropertyDetail extends Property {
  listings: PropertyListingHistoryItem[];
}
