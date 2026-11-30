import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { referenceApi } from "../api/reference";
import { useToast } from "../context/ToastContext";

export function ReferenceDataPage() {
  const qc = useQueryClient();
  const { pushSuccess, pushError } = useToast();
  const [tab, setTab] = useState<"cities" | "districts" | "amenities">("cities");

  const [newCity, setNewCity] = useState("");
  const [selectedCityId, setSelectedCityId] = useState<number | "">("");
  const [newDistrictCityId, setNewDistrictCityId] = useState<number | "">("");
  const [newDistrict, setNewDistrict] = useState("");
  const [newAmenity, setNewAmenity] = useState("");

  const citiesQuery = useQuery({ queryKey: ["cities"], queryFn: referenceApi.listCities });
  const districtsQuery = useQuery({
    queryKey: ["districts", selectedCityId || "all"],
    queryFn: () => referenceApi.listDistricts(selectedCityId ? Number(selectedCityId) : undefined),
  });
  const amenitiesQuery = useQuery({ queryKey: ["amenities"], queryFn: referenceApi.listAmenities });

  const createCity = useMutation({
    mutationFn: () => referenceApi.createCity(newCity),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cities"] });
      setNewCity("");
      pushSuccess("City created");
    },
    onError: (err) => pushError("Could not create city", err),
  });

  const deleteCity = useMutation({
    mutationFn: (id: number) => referenceApi.deleteCity(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cities"] });
      pushSuccess("City deleted");
    },
    onError: (err) => pushError("Cannot delete city", err),
  });

  const createDistrict = useMutation({
    mutationFn: () =>
      referenceApi.createDistrict({
        city_id: Number(newDistrictCityId),
        name: newDistrict,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["districts"] });
      qc.invalidateQueries({ queryKey: ["cities"] });
      setNewDistrict("");
      pushSuccess("District created");
    },
    onError: (err) => pushError("Could not create district", err),
  });

  const deleteDistrict = useMutation({
    mutationFn: (id: number) => referenceApi.deleteDistrict(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["districts"] });
      qc.invalidateQueries({ queryKey: ["cities"] });
      pushSuccess("District deleted");
    },
    onError: (err) => pushError("Cannot delete district", err),
  });

  const createAmenity = useMutation({
    mutationFn: () => referenceApi.createAmenity(newAmenity),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["amenities"] });
      setNewAmenity("");
      pushSuccess("Amenity created");
    },
    onError: (err) => pushError("Could not create amenity", err),
  });

  const deleteAmenity = useMutation({
    mutationFn: (id: number) => referenceApi.deleteAmenity(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["amenities"] });
      pushSuccess("Amenity deleted");
    },
    onError: (err) => pushError("Cannot delete amenity", err),
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Reference Data Administration</h1>
        <p className="text-sm text-slate-500">
          Maintain cities, districts, and property amenities. Referenced items are protected by ON DELETE RESTRICT.
        </p>
      </div>

      <div className="flex gap-2">
        {(
          [
            ["cities", "Cities"],
            ["districts", "Districts"],
            ["amenities", "Amenities"],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              tab === k ? "bg-indigo-600 text-white" : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "cities" && (
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createCity.mutate();
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              required
              value={newCity}
              onChange={(e) => setNewCity(e.target.value)}
              placeholder="New city name..."
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={createCity.isPending}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" /> Add City
            </button>
          </form>

          <div className="divide-y divide-slate-100">
            {citiesQuery.data?.map((c) => (
              <div key={c.city_id} className="flex items-center justify-between py-2.5">
                <div>
                  <span className="font-medium text-slate-900">{c.name}</span>
                  <span className="ml-2 text-xs text-slate-400">{c.district_count} districts</span>
                </div>
                <button
                  type="button"
                  onClick={() => deleteCity.mutate(c.city_id)}
                  className="rounded p-1.5 text-rose-600 hover:bg-rose-50"
                  title="Delete city"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "districts" && (
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createDistrict.mutate();
            }}
            className="flex flex-wrap gap-2"
          >
            <select
              required
              value={newDistrictCityId}
              onChange={(e) => setNewDistrictCityId(e.target.value ? Number(e.target.value) : "")}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="">Select City</option>
              {citiesQuery.data?.map((c) => (
                <option key={c.city_id} value={c.city_id}>{c.name}</option>
              ))}
            </select>
            <input
              type="text"
              required
              value={newDistrict}
              onChange={(e) => setNewDistrict(e.target.value)}
              placeholder="New district name..."
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={createDistrict.isPending}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" /> Add District
            </button>
          </form>

          <div className="flex items-center gap-2 border-t border-slate-100 pt-3">
            <span className="text-xs font-medium text-slate-500">Filter by City:</span>
            <select
              value={selectedCityId}
              onChange={(e) => setSelectedCityId(e.target.value ? Number(e.target.value) : "")}
              className="rounded-lg border border-slate-300 px-2.5 py-1 text-sm"
            >
              <option value="">All Cities</option>
              {citiesQuery.data?.map((c) => (
                <option key={c.city_id} value={c.city_id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div className="divide-y divide-slate-100">
            {districtsQuery.data?.map((d) => (
              <div key={d.district_id} className="flex items-center justify-between py-2.5">
                <div>
                  <span className="font-medium text-slate-900">{d.name}</span>
                  <span className="ml-2 text-xs text-slate-400">{d.city_name}</span>
                </div>
                <button
                  type="button"
                  onClick={() => deleteDistrict.mutate(d.district_id)}
                  className="rounded p-1.5 text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "amenities" && (
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createAmenity.mutate();
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              required
              value={newAmenity}
              onChange={(e) => setNewAmenity(e.target.value)}
              placeholder="New amenity name..."
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={createAmenity.isPending}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" /> Add Amenity
            </button>
          </form>

          <div className="divide-y divide-slate-100">
            {amenitiesQuery.data?.map((a) => (
              <div key={a.amenity_id} className="flex items-center justify-between py-2.5">
                <span className="font-medium text-slate-900">{a.name}</span>
                <button
                  type="button"
                  onClick={() => deleteAmenity.mutate(a.amenity_id)}
                  className="rounded p-1.5 text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
