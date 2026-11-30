import { api } from "./client";
import {
  DashboardSummary,
  DistrictPriceStats,
  NoViewingListing,
  OfficeTopAgent,
  OverpricedListing,
  SalesVolume,
} from "../types/analytics";
import { PaginatedResponse } from "../types/common";

export const analyticsApi = {
  dashboard: (year?: number) => api.get<DashboardSummary>("/analytics/dashboard", { year }),
  salesSummary: (params?: { from_date?: string; to_date?: string; group_by?: "month" | "year" }) =>
    api.get<SalesVolume[]>("/analytics/sales-summary", params),
  districtPrices: (minSales = 1) => api.get<DistrictPriceStats[]>("/analytics/district-prices", { min_sales: minSales }),
  officeTopAgents: (params?: { year?: number; top_n?: number }) =>
    api.get<OfficeTopAgent[]>("/analytics/office-top-agents", params),
  overpricedListings: (params?: { threshold_pct?: number; limit?: number }) =>
    api.get<OverpricedListing[]>("/analytics/overpriced-listings", params),
  noViewingListings: (params?: { page?: number; page_size?: number }) =>
    api.get<PaginatedResponse<NoViewingListing>>("/analytics/no-viewing-listings", params),
};
