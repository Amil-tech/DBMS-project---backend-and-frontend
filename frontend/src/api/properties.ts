import { api } from "./client";
import { PaginatedResponse, PropertyType } from "../types/common";
import { Property, PropertyDetail } from "../types/property";
import { Amenity } from "../types/reference";

export const propertiesApi = {
  list: (params?: {
    city_id?: number;
    district_id?: number;
    property_type?: PropertyType | "";
    owner_id?: number;
    amenity_ids?: number[];
    min_area?: number;
    max_area?: number;
    search?: string;
    page?: number;
    page_size?: number;
  }) => api.get<PaginatedResponse<Property>>("/properties", params),
  get: (propertyId: number) => api.get<PropertyDetail>(`/properties/${propertyId}`),
  create: (payload: Record<string, unknown>) => api.post<PropertyDetail>("/properties", payload),
  update: (propertyId: number, payload: Record<string, unknown>) =>
    api.patch<PropertyDetail>(`/properties/${propertyId}`, payload),
  putAmenities: (propertyId: number, amenityIds: number[]) =>
    api.put<Amenity[]>(`/properties/${propertyId}/amenities`, { amenity_ids: amenityIds }),
  delete: (propertyId: number) => api.delete(`/properties/${propertyId}`),
};
