import { api } from "./client";
import { PaginatedResponse, PaymentMethod } from "../types/common";
import { OverduePaymentsResponse, Payment, TopDebtor } from "../types/payment";

export const paymentsApi = {
  list: (params?: Record<string, unknown>) => api.get<PaginatedResponse<Payment>>("/payments", params),
  listOverdue: (params?: Record<string, unknown>) =>
    api.get<OverduePaymentsResponse>("/payments/overdue", params),
  topDebtors: (limit = 20) => api.get<TopDebtor[]>("/payments/overdue/debtors", { limit }),
  record: (contractId: number, installmentNo: number, payload: { method: PaymentMethod; paid_date?: string }) =>
    api.post<Payment>(`/payments/${contractId}/${installmentNo}/record`, payload),
};
