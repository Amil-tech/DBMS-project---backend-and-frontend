import { api } from "./client";
import { PaginatedResponse } from "../types/common";
import { Viewing } from "../types/viewing";

export const viewingsApi = {
  list: (params?: Record<string, unknown>) => api.get<PaginatedResponse<Viewing>>("/viewings", params),
  create: (payload: { listing_id: number; client_id: number; agent_id: number; scheduled_at: string }) =>
    api.post<Viewing>("/viewings", payload),
  update: (viewingId: number, payload: { scheduled_at?: string; status?: string; rating?: number | null }) =>
    api.patch<Viewing>(`/viewings/${viewingId}`, payload),
};
