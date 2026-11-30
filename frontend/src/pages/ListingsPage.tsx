import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus, Search } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { listingsApi } from "../api/listings";
import { referenceApi } from "../api/reference";
import { ListingFormModal } from "../components/domain/ListingFormModal";
import { Column, DataTable } from "../components/ui/DataTable";
import { StatusBadge } from "../components/ui/StatusBadge";
import { useRole } from "../context/RoleContext";
import { ActiveListingView, Listing } from "../types/listing";
import { formatAZN, formatDate } from "../utils/format";

export function ListingsPage() {
  const navigate = useNavigate();
  const { activeAgentId } = useRole();

  const [tab, setTab] = useState<"open" | "all">("open");
  const [onlyMine, setOnlyMine] = useState(false);
  const [cityId, setCityId] = useState<number | "">("");
  const [districtId, setDistrictId] = useState<number | "">("");
  const [listingType, setListingType] = useState("");
  const [propertyType, setPropertyType] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [minArea, setMinArea] = useState("");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("listed_date");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);

  const citiesQuery = useQuery({ queryKey: ["cities"], queryFn: referenceApi.listCities });
  const districtsQuery = useQuery({
    queryKey: ["districts", cityId || "all"],
    queryFn: () => referenceApi.listDistricts(cityId ? Number(cityId) : undefined),
  });

  const queryParams = {
    city_id: cityId || undefined,
    district_id: districtId || undefined,
    listing_type: listingType || undefined,
    property_type: propertyType || undefined,
    status: tab === "all" ? statusFilter || undefined : undefined,
    agent_id: onlyMine && activeAgentId ? activeAgentId : undefined,
    min_price: minPrice || undefined,
    max_price: maxPrice || undefined,
    min_area: minArea || undefined,
    search: search.trim() || undefined,
    sort_by: sortBy,
    sort_dir: sortDir,
    page,
    page_size: 20,
  };

  const openQuery = useQuery({
    queryKey: ["listings", "open", queryParams],
    queryFn: () => listingsApi.listOpen(queryParams),
    enabled: tab === "open",
  });

  const allQuery = useQuery({
    queryKey: ["listings", "all", queryParams],
    queryFn: () => listingsApi.list(queryParams),
    enabled: tab === "all",
  });

  const activeData = tab === "open" ? openQuery.data : allQuery.data;
  const loading = tab === "open" ? openQuery.isLoading : allQuery.isLoading;

  const handleSort = (key: string) => {
    if (sortBy === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(key);
      setSortDir("desc");
    }
    setPage(1);
  };

  const columns: Column<Listing | ActiveListingView>[] = [
    {
      key: "listing_id",
      header: "ID",
      sortKey: "listing_id",
      render: (r) => <span className="font-mono text-xs text-slate-500">#{r.listing_id}</span>,
    },
    {
      key: "property",
      header: "Property & Location",
      render: (r) => (
        <div>
          <div className="font-medium text-slate-900">{r.street_address}</div>
          <div className="text-xs text-slate-500">
            {r.district_name}, {r.city_name}
          </div>
        </div>
      ),
    },
    {
      key: "types",
      header: "Type",
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <StatusBadge status={r.listing_type} />
          {r.property_type && <StatusBadge status={r.property_type} />}
        </div>
      ),
    },
    {
      key: "area_sqm",
      header: "Area",
      sortKey: "area_sqm",
      align: "right",
      render: (r) => <span className="tabular-nums">{r.area_sqm} m²</span>,
    },
    {
      key: "asking_price",
      header: "Asking Price",
      sortKey: "asking_price",
      align: "right",
      render: (r) => <span className="font-semibold text-slate-900 tabular-nums">{formatAZN(r.asking_price)}</span>,
    },
    {
      key: "price_per_sqm",
      header: "Price / m²",
      sortKey: "price_per_sqm",
      align: "right",
      render: (r) => <span className="text-xs text-slate-600 tabular-nums">{formatAZN(r.price_per_sqm)}</span>,
    },
    {
      key: "agent_name",
      header: "Agent",
      render: (r) => (
        <div>
          <div className="text-slate-800">{r.agent_name}</div>
          <div className="text-xs text-slate-400">{r.office_name}</div>
        </div>
      ),
    },
    {
      key: "listed_date",
      header: "Listed",
      sortKey: "listed_date",
      render: (r) => (
        <div>
          <div>{formatDate(r.listed_date)}</div>
          <div className="text-xs text-slate-400">{r.days_on_market}d on market</div>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (r) => <StatusBadge status={r.status} />,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Property Listings</h1>
          <p className="text-sm text-slate-500">
            Search open market inventory or inspect complete historical listings.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          New Listing
        </button>
      </div>

      {/* Tabs + Quick Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex rounded-lg border border-slate-200 bg-white p-1">
          <button
            type="button"
            onClick={() => {
              setTab("open");
              setPage(1);
            }}
            className={`rounded-md px-3.5 py-1.5 text-sm font-medium ${
              tab === "open" ? "bg-indigo-600 text-white" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Open Market (Active & Under Offer)
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("all");
              setPage(1);
            }}
            className={`rounded-md px-3.5 py-1.5 text-sm font-medium ${
              tab === "all" ? "bg-indigo-600 text-white" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            All Listings History
          </button>
        </div>

        {activeAgentId && (
          <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={onlyMine}
              onChange={(e) => {
                setOnlyMine(e.target.checked);
                setPage(1);
              }}
              className="rounded border-slate-300 text-indigo-600"
            />
            My Listings Only
          </label>
        )}
      </div>

      {/* Filter Bar */}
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
            placeholder="Address, district, or agent..."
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
          value={listingType}
          onChange={(e) => {
            setListingType(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">Sale & Rent</option>
          <option value="SALE">SALE</option>
          <option value="RENT">RENT</option>
        </select>
        <select
          value={propertyType}
          onChange={(e) => {
            setPropertyType(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All Property Types</option>
          <option value="APARTMENT">APARTMENT</option>
          <option value="HOUSE">HOUSE</option>
          <option value="COMMERCIAL">COMMERCIAL</option>
        </select>

        <input
          type="number"
          value={minPrice}
          onChange={(e) => {
            setMinPrice(e.target.value);
            setPage(1);
          }}
          placeholder="Min Price (AZN)"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <input
          type="number"
          value={maxPrice}
          onChange={(e) => {
            setMaxPrice(e.target.value);
            setPage(1);
          }}
          placeholder="Max Price (AZN)"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <input
          type="number"
          value={minArea}
          onChange={(e) => {
            setMinArea(e.target.value);
            setPage(1);
          }}
          placeholder="Min Area (m²)"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        {tab === "all" && (
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="UNDER_OFFER">UNDER OFFER</option>
            <option value="CLOSED">CLOSED</option>
            <option value="WITHDRAWN">WITHDRAWN</option>
          </select>
        )}
      </div>

      <DataTable
        columns={columns}
        data={activeData?.items || []}
        rowKey={(r) => r.listing_id}
        loading={loading}
        page={activeData?.page}
        pageSize={activeData?.page_size}
        total={activeData?.total}
        totalPages={activeData?.total_pages}
        onPageChange={setPage}
        sortBy={sortBy}
        sortDir={sortDir}
        onSort={handleSort}
        onRowClick={(r) => navigate(`/listings/${r.listing_id}`)}
      />

      <ListingFormModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(id) => navigate(`/listings/${id}`)}
      />
    </div>
  );
}
