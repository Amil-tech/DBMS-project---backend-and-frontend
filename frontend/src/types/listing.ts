import { ListingStatus, ListingType, PropertyType } from "./common";
import { Property } from "./property";

export interface PriceHistoryItem {
  history_id: number;
  listing_id: number;
  old_price: string;
  new_price: string;
  changed_at: string;
}

export interface Listing {
  listing_id: number;
  property_id: number;
  agent_id: number;
  listing_type: ListingType;
  asking_price: string;
  listed_date: string;
  status: ListingStatus;
  closed_date: string | null;
  street_address?: string | null;
  district_name?: string | null;
  city_name?: string | null;
  property_type?: PropertyType | null;
  area_sqm?: string | null;
  agent_name?: string | null;
  office_name?: string | null;
  price_per_sqm?: string | null;
  days_on_market: number;
}

export interface ActiveListingView {
  listing_id: number;
  property_id: number;
  listing_type: ListingType;
  status: ListingStatus;
  asking_price: string;
  listed_date: string;
  days_on_market: number;
  price_per_sqm: string;
  property_type: PropertyType;
  area_sqm: string;
  street_address: string;
  district_id: number;
  district_name: string;
  city_id: number;
  city_name: string;
  agent_id: number;
  agent_name: string;
  office_name: string;
}

export interface ListingDetail extends Listing {
  property_detail?: Property | null;
  price_history: PriceHistoryItem[];
  viewings: Array<{
    viewing_id: number;
    client_id: number;
    client_name: string;
    client_phone: string;
    agent_id: number;
    agent_name: string;
    scheduled_at: string;
    status: string;
    rating: number | null;
  }>;
  offers: Array<{
    offer_id: number;
    client_id: number;
    client_name: string;
    client_fin: string;
    amount: string;
    offer_date: string;
    status: string;
  }>;
  contract?: {
    contract_id: number;
    contract_type: string;
    signed_date: string;
    client_id: number;
    client_name: string;
  } | null;
}
