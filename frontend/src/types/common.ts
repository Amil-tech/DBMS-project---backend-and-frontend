export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ApiErrorPayload {
  error?: {
    code?: string;
    message?: string;
    constraint?: string | null;
    details?: unknown;
  };
  detail?: string;
}

export type PropertyType = "APARTMENT" | "HOUSE" | "COMMERCIAL";
export type CommercialUsageType = "OFFICE" | "RETAIL" | "WAREHOUSE";
export type ListingType = "SALE" | "RENT";
export type ListingStatus = "ACTIVE" | "UNDER_OFFER" | "CLOSED" | "WITHDRAWN";
export type ViewingStatus = "SCHEDULED" | "DONE" | "CANCELLED";
export type OfferStatus = "PENDING" | "ACCEPTED" | "REJECTED" | "WITHDRAWN";
export type ContractType = "SALE" | "LEASE";
export type PaymentMethod = "CASH" | "CARD" | "BANK_TRANSFER";
export type PaymentStatus = "PAID" | "OVERDUE" | "UPCOMING";
export type AgencyRole = "AGENT" | "MANAGER" | "ADMIN";
