import { ContractType } from "./common";
import { Payment } from "./payment";

export interface Contract {
  contract_id: number;
  listing_id: number;
  client_id: number;
  contract_type: ContractType;
  signed_date: string;
  client_name?: string | null;
  client_fin?: string | null;
  client_phone?: string | null;
  property_id?: number | null;
  street_address?: string | null;
  district_name?: string | null;
  city_name?: string | null;
  agent_id?: number | null;
  agent_name?: string | null;
  contract_value?: string | null;
  commission_amount?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  deposit_amount?: string | null;
  total_installments: number;
  paid_installments: number;
  overdue_installments: number;
}

export interface ContractDetail extends Contract {
  sale_detail?: {
    contract_id: number;
    offer_id: number;
    offer_amount: string;
    commission_amount: string;
  } | null;
  lease_detail?: {
    contract_id: number;
    start_date: string;
    end_date: string;
    monthly_rent: string;
    deposit_amount: string;
  } | null;
  payments: Payment[];
}
