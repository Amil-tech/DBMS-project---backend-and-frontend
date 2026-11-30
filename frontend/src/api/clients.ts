import { api } from "./client";
import { Client, ClientDetail } from "../types/client";
import { PaginatedResponse } from "../types/common";

export const clientsApi = {
  list: (params?: {
    search?: string;
    fin_code?: string;
    role?: string;
    page?: number;
    page_size?: number;
  }) => api.get<PaginatedResponse<Client>>("/clients", params),
  get: (clientId: number) => api.get<ClientDetail>(`/clients/${clientId}`),
  create: (payload: {
    fin_code: string;
    first_name: string;
    last_name: string;
    email?: string | null;
    phone: string;
  }) => api.post<Client>("/clients", payload),
  update: (clientId: number, payload: Record<string, unknown>) =>
    api.patch<Client>(`/clients/${clientId}`, payload),
  delete: (clientId: number) => api.delete(`/clients/${clientId}`),
};
