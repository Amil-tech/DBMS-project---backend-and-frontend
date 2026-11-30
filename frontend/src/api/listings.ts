import { api } from "./client";
import { PaginatedResponse } from "../types/common";
import { ActiveListingView, Listing, ListingDetail, PriceHistoryItem } from "../types/listing";

export const listingsApi = {
  list: (params?: Record<string, unknown>) => api.get<PaginatedResponse<Listing>>("/listings", params),
  listOpen: (params?: Record<string, unknown>) =>
    api.get<PaginatedResponse<ActiveListingView>>("/listings/open", params),
  search: (params?: Record<string, unknown>) =>
    api.get<PaginatedResponse<ActiveListingView>>("/listings/search", params),
  get: (listingId: number) => api.get<ListingDetail>(`/listings/${listingId}`),
  create: (payload: {
    property_id: number;
    agent_id: number;
    listing_type: "SALE" | "RENT";
    asking_price: number;
    listed_date?: string;
  }) => api.post<Listing>("/listings", payload),
  updatePrice: (listingId: number, askingPrice: number) =>
    api.patch<{ listing: Listing; latest_price_change: PriceHistoryItem | null }>(
      `/listings/${listingId}/price`,
      { asking_price: askingPrice }
    ),
  withdraw: (listingId: number, closedDate?: string) =>
    api.patch<Listing>(`/listings/${listingId}/withdraw`, closedDate ? { closed_date: closedDate } : {}),
  reassignAgent: (listingId: number, agentId: number) =>
    api.patch<Listing>(`/listings/${listingId}/agent`, { agent_id: agentId }),
  priceHistory: (listingId: number) => api.get<PriceHistoryItem[]>(`/listings/${listingId}/price-history`),
};
