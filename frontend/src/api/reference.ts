import { api } from "./client";
import { Amenity, City, District, Office } from "../types/reference";

export const healthApi = {
  check: () => api.get<{ status: string; database: string; schema: string; table_count: number }>("/health"),
};

export const referenceApi = {
  listCities: () => api.get<City[]>("/cities"),
  createCity: (name: string) => api.post<City>("/cities", { name }),
  updateCity: (cityId: number, name: string) => api.patch<City>(`/cities/${cityId}`, { name }),
  deleteCity: (cityId: number) => api.delete(`/cities/${cityId}`),

  listDistricts: (cityId?: number) => api.get<District[]>("/districts", { city_id: cityId }),
  createDistrict: (payload: { city_id: number; name: string }) => api.post<District>("/districts", payload),
  updateDistrict: (districtId: number, payload: { city_id?: number; name?: string }) =>
    api.patch<District>(`/districts/${districtId}`, payload),
  deleteDistrict: (districtId: number) => api.delete(`/districts/${districtId}`),

  listAmenities: () => api.get<Amenity[]>("/amenities"),
  createAmenity: (name: string) => api.post<Amenity>("/amenities", { name }),
  updateAmenity: (amenityId: number, name: string) => api.patch<Amenity>(`/amenities/${amenityId}`, { name }),
  deleteAmenity: (amenityId: number) => api.delete(`/amenities/${amenityId}`),

  listOffices: (params?: { district_id?: number; city_id?: number }) => api.get<Office[]>("/offices", params),
  createOffice: (payload: { name: string; street_address: string; district_id: number; phone: string }) =>
    api.post<Office>("/offices", payload),
  updateOffice: (
    officeId: number,
    payload: { name?: string; street_address?: string; district_id?: number; phone?: string }
  ) => api.patch<Office>(`/offices/${officeId}`, payload),
  deleteOffice: (officeId: number) => api.delete(`/offices/${officeId}`),
};
