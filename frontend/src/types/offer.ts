import { OfferStatus } from "./common";

export interface Offer {
  offer_id: number;
  listing_id: number;
  client_id: number;
  amount: string;
  offer_date: string;
  status: OfferStatus;
  street_address?: string | null;
  district_name?: string | null;
  asking_price?: string | null;
  listing_status?: string | null;
  client_name?: string | null;
  client_fin?: string | null;
  agent_id?: number | null;
  agent_name?: string | null;
  agent_commission_rate?: string | null;
}

export interface AcceptOfferResult {
  offer: Offer;
  contract_id: number;
  signed_date: string;
  commission_amount: string;
  listing_id: number;
  listing_status: string;
  property_id: number;
  new_owner_id: number;
  payments: Array<{
    contract_id: number;
    installment_no: number;
    due_date: string;
    amount: string;
    paid_date: string | null;
    method: string | null;
  }>;
}
