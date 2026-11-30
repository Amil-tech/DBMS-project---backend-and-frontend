import { ViewingStatus } from "./common";

export interface Viewing {
  viewing_id: number;
  listing_id: number;
  client_id: number;
  agent_id: number;
  scheduled_at: string;
  status: ViewingStatus;
  rating: number | null;
  street_address?: string | null;
  district_name?: string | null;
  city_name?: string | null;
  listing_type?: string | null;
  asking_price?: string | null;
  client_name?: string | null;
  client_phone?: string | null;
  agent_name?: string | null;
}
