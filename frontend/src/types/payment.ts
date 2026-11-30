import { PaginatedResponse, PaymentMethod, PaymentStatus } from "./common";

export interface Payment {
  contract_id: number;
  installment_no: number;
  due_date: string;
  amount: string;
  paid_date: string | null;
  method: PaymentMethod | null;
  status: PaymentStatus;
  days_overdue: number;
  contract_type?: string | null;
  client_id?: number | null;
  client_name?: string | null;
  client_phone?: string | null;
  street_address?: string | null;
}

export interface OverduePayment {
  contract_id: number;
  installment_no: number;
  due_date: string;
  amount: string;
  days_overdue: number;
  contract_type: string;
  client_id: number;
  client_name: string;
  client_phone: string;
  street_address: string;
  agent_name: string;
}

export interface OverduePaymentsResponse extends PaginatedResponse<OverduePayment> {
  total_overdue_count: number;
  total_overdue_amount: string;
}

export interface TopDebtor {
  client_id: number;
  client_name: string;
  client_phone: string;
  overdue_payments: number;
  total_overdue: string;
  longest_delay_days: number;
}
