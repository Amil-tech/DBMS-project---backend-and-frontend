import { api } from "./client";
import { PaginatedResponse } from "../types/common";
import { AcceptOfferResult, Offer } from "../types/offer";

export const offersApi = {
  list: (params?: Record<string, unknown>) => api.get<PaginatedResponse<Offer>>("/offers", params),
  create: (payload: { listing_id: number; client_id: number; amount: number; offer_date?: string }) =>
    api.post<Offer>("/offers", payload),
  accept: (offerId: number) => api.post<AcceptOfferResult>(`/offers/${offerId}/accept`, {}),
  reject: (offerId: number) => api.post<Offer>(`/offers/${offerId}/reject`, {}),
  withdraw: (offerId: number) => api.post<Offer>(`/offers/${offerId}/withdraw`, {}),
};
