import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus, Search } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { propertiesApi } from "../api/properties";
import { referenceApi } from "../api/reference";
import { PropertyFormModal } from "../components/domain/PropertyFormModal";
import { Column, DataTable } from "../components/ui/DataTable";
import { StatusBadge } from "../components/ui/StatusBadge";
import { PropertyType } from "../types/common";
import { Property } from "../types/property";

export function PropertiesPage() {
  const navigate = useNavigate();
  const [cityId, setCityId] = useState<number | "">("");
  const [districtId, setDistrictId] = useState<number | "">("");
  const [propertyType, setPropertyType] = useState<PropertyType | "">("");
  const [minArea, setMinArea] = useState("");
  const [maxArea, setMaxArea] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);

  const citiesQuery = useQuery({ queryKey: ["cities"], queryFn: referenceApi.listCities });
  const districtsQuery = useQuery({
    queryKey: ["districts", cityId || "all"],
    queryFn: () => referenceApi.listDistricts(cityId ? Number(cityId) : undefined),
  });

  const propsQuery = useQuery({
    queryKey: ["properties", { cityId, districtId, propertyType, minArea, maxArea, search, page }],
    queryFn: () =>
      propertiesApi.list({
        city_id: cityId ? Number(cityId) : undefined,
        district_id: districtId ? Number(districtId) : undefined,
        property_type: propertyType,
        min_area: minArea ? Number(minArea) : undefined,
        max_area: maxArea ? Number(maxArea) : undefined,
        search: search.trim() || undefined,
        page,
        page_size: 20,
      }),
  });

  const renderSpecs = (p: Property) => {
    if (p.apartment) {
      return `Floor ${p.apartment.floor_no}/${p.apartment.total_floors} · ${p.apartment.room_count} rms`;
    }
    if (p.house) {
      return `Land ${p.house.land_area_sqm} m² · ${p.house.floor_count} fl · ${p.house.room_count} rms`;
    }
    if (p.commercial_property) {
      return `${p.commercial_property.usage_type} · ${p.commercial_property.parking_spaces} parking`;
    }
    return "—";
  };

  const columns: Column<Property>[] = [
    {
      key: "id",
      header: "ID",
      render: (p) => <span className="font-mono text-xs text-slate-500">#{p.property_id}</span>,
    },
    {
      key: "address",
      header: "Address & District",
      render: (p) => (
        <div>
          <div className="font-medium text-slate-900">{p.street_address}</div>
          <div className="text-xs text-slate-500">
            {p.district_name}, {p.city_name}
          </div>
        </div>
      ),
    },
    {
      key: "type",
      header: "Type & Specs",
      render: (p) => (
        <div>
          <StatusBadge status={p.property_type} />
          <div className="mt-1 text-xs text-slate-500">{renderSpecs(p)}</div>
        </div>
      ),
    },
    {
      key: "area",
      header: "Area / Year",
      align: "right",
      render: (p) => (
        <div>
          <div className="font-medium tabular-nums">{p.area_sqm} m²</div>
          <div className="text-xs text-slate-400">{p.year_built ?? "—"}</div>
        </div>
      ),
    },
    {
      key: "owner",
      header: "Owner",
      render: (p) => (
        <div>
          <div className="text-slate-800">{p.owner_name}</div>
          <div className="font-mono text-xs text-slate-400">{p.owner_fin}</div>
        </div>
      ),
    },
    {
      key: "listing",
      header: "Market Status",
      render: (p) =>
        p.has_open_listing ? (
          <StatusBadge status="ACTIVE" label={`Open (#${p.open_listing_id})`} />
        ) : (
          <span className="text-xs text-slate-400">Off Market</span>
        ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Properties Registry</h1>
          <p className="text-sm text-slate-500">
            Manage apartments, houses, commercial properties, owners, and amenities.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" /> Register Property
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative lg:col-span-2">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Street address, owner name, or FIN..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm"
          />
        </div>
        <select
          value={cityId}
          onChange={(e) => {
            setCityId(e.target.value ? Number(e.target.value) : "");
            setDistrictId("");
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All Cities</option>
          {citiesQuery.data?.map((c) => (
            <option key={c.city_id} value={c.city_id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={districtId}
          onChange={(e) => {
            setDistrictId(e.target.value ? Number(e.target.value) : "");
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All Districts</option>
          {districtsQuery.data?.map((d) => (
            <option key={d.district_id} value={d.district_id}>
              {d.name}
            </option>
          ))}
        </select>
        <select
          value={propertyType}
          onChange={(e) => {
            setPropertyType(e.target.value as PropertyType | "");
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All Types</option>
          <option value="APARTMENT">APARTMENT</option>
          <option value="HOUSE">HOUSE</option>
          <option value="COMMERCIAL">COMMERCIAL</option>
        </select>
        <div className="flex gap-2">
          <input
            type="number"
            value={minArea}
            onChange={(e) => {
              setMinArea(e.target.value);
              setPage(1);
            }}
            placeholder="Min m²"
            className="w-1/2 rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
          />
          <input
            type="number"
            value={maxArea}
            onChange={(e) => {
              setMaxArea(e.target.value);
              setPage(1);
            }}
            placeholder="Max m²"
            className="w-1/2 rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
          />
        </div>
      </div>

      <DataTable
        columns={columns}
        data={propsQuery.data?.items || []}
        rowKey={(p) => p.property_id}
        loading={propsQuery.isLoading}
        page={propsQuery.data?.page}
        pageSize={propsQuery.data?.page_size}
        total={propsQuery.data?.total}
        totalPages={propsQuery.data?.total_pages}
        onPageChange={setPage}
        onRowClick={(p) => navigate(`/properties/${p.property_id}`)}
      />

      <PropertyFormModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSaved={(p) => navigate(`/properties/${p.property_id}`)}
      />
    </div>
  );
}
