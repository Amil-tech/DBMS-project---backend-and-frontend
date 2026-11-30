import { api } from "./client";
import { PaginatedResponse } from "../types/common";
import { Contract, ContractDetail } from "../types/contract";

export const contractsApi = {
  list: (params?: Record<string, unknown>) => api.get<PaginatedResponse<Contract>>("/contracts", params),
  get: (contractId: number) => api.get<ContractDetail>(`/contracts/${contractId}`),
  createLease: (payload: {
    listing_id: number;
    client_id: number;
    start_date: string;
    duration_months: number;
    monthly_rent: number;
    deposit_amount?: number | null;
    signed_date?: string;
  }) => api.post<ContractDetail>("/contracts/leases", payload),
};
