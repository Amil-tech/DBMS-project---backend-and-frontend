import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { analyticsApi } from "../api/analytics";
import { Column, DataTable } from "../components/ui/DataTable";
import { StatusBadge } from "../components/ui/StatusBadge";
import { DistrictPriceStats, NoViewingListing, OfficeTopAgent, OverpricedListing } from "../types/analytics";
import { formatAZN, formatDate } from "../utils/format";

export function AnalyticsPage() {
  const [minSales, setMinSales] = useState(50);
  const [year, setYear] = useState(2025);
  const [thresholdPct, setThresholdPct] = useState(30);
  const [noViewingPage, setNoViewingPage] = useState(1);

  const districtQuery = useQuery({
    queryKey: ["analytics", "district-prices", minSales],
    queryFn: () => analyticsApi.districtPrices(minSales),
  });

  const topAgentsQuery = useQuery({
    queryKey: ["analytics", "office-top-agents", year],
    queryFn: () => analyticsApi.officeTopAgents({ year, top_n: 3 }),
  });

  const overpricedQuery = useQuery({
    queryKey: ["analytics", "overpriced", thresholdPct],
    queryFn: () => analyticsApi.overpricedListings({ threshold_pct: thresholdPct, limit: 50 }),
  });

  const noViewingQuery = useQuery({
    queryKey: ["analytics", "no-viewings", noViewingPage],
    queryFn: () => analyticsApi.noViewingListings({ page: noViewingPage, page_size: 10 }),
  });

  const chartData = (districtQuery.data || []).slice(0, 12).map((d) => ({
    name: `${d.district_name}`,
    avgPrice: Number(d.avg_price_per_sqm),
  }));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Market & Performance Analytics</h1>
        <p className="text-sm text-slate-500">
          Powered by the report&apos;s SQL analytical queries (Q4, Q6, Q8 CTE rewrite, Q9 window rankings).
        </p>
      </div>

      {/* Q6: District Avg Price per m² */}
      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Average Sold Price per m² by District (Q6)</h2>
            <p className="text-xs text-slate-500">Completed sales grouped by city & district</p>
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
            Min Sales:
            <input
              type="number"
              min="1"
              value={minSales}
              onChange={(e) => setMinSales(Math.max(1, Number(e.target.value) || 1))}
              className="w-20 rounded-lg border border-slate-300 px-2.5 py-1 text-sm"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis dataKey="name" type="category" width={95} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v: number) => [formatAZN(v), "Avg / m²"]} />
                <Bar dataKey="avgPrice" fill="#4f46e5" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <DataTable<DistrictPriceStats>
            columns={[
              { key: "city", header: "City", render: (d) => d.city_name },
              { key: "district", header: "District", render: (d) => <span className="font-medium">{d.district_name}</span> },
              { key: "sales", header: "Sales", align: "right", render: (d) => d.sales_count },
              {
                key: "avg",
                header: "Avg Price / m²",
                align: "right",
                render: (d) => <span className="font-semibold tabular-nums">{formatAZN(d.avg_price_per_sqm)}</span>,
              },
            ]}
            data={districtQuery.data || []}
            rowKey={(d) => `${d.city_name}-${d.district_name}`}
            loading={districtQuery.isLoading}
          />
        </div>
      </section>

      {/* Q9: Top 3 Agents per Office */}
      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Top 3 Agents per Office by Sales Volume (Q9)</h2>
            <p className="text-xs text-slate-500">CTE + RANK() OVER (PARTITION BY office_id ORDER BY volume DESC)</p>
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
            Year:
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="rounded-lg border border-slate-300 px-2.5 py-1 text-sm"
            >
              {[2026, 2025, 2024, 2023, 2022].map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </label>
        </div>
        <DataTable<OfficeTopAgent>
          columns={[
            { key: "office", header: "Office", render: (r) => <span className="font-medium">{r.office_name}</span> },
            {
              key: "rank",
              header: "Rank",
              align: "center",
              render: (r) => (
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-indigo-50 text-xs font-bold text-indigo-700">
                  #{r.rank_in_office}
                </span>
              ),
            },
            { key: "agent", header: "Agent", render: (r) => <span className="font-semibold text-slate-900">{r.agent_name}</span> },
            { key: "sales", header: "Sales", align: "right", render: (r) => r.sales_count },
            {
              key: "vol",
              header: "Sales Volume",
              align: "right",
              render: (r) => <span className="font-bold text-emerald-700 tabular-nums">{formatAZN(r.sales_volume)}</span>,
            },
          ]}
          data={topAgentsQuery.data || []}
          rowKey={(r) => `${r.office_id}-${r.agent_id}`}
          loading={topAgentsQuery.isLoading}
        />
      </section>

      {/* Q8 (CTE Rewrite): Overpriced Open Sale Listings */}
      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Overpriced Open Sale Listings (Q8 · Optimized CTE Rewrite)
            </h2>
            <p className="text-xs text-slate-500">
              Open SALE listings priced significantly above their district average price per m².
            </p>
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
            Above District Avg (%):
            <input
              type="number"
              min="5"
              max="300"
              value={thresholdPct}
              onChange={(e) => setThresholdPct(Number(e.target.value) || 30)}
              className="w-20 rounded-lg border border-slate-300 px-2.5 py-1 text-sm"
            />
          </label>
        </div>
        <DataTable<OverpricedListing>
          columns={[
            {
              key: "listing",
              header: "Listing",
              render: (r) => (
                <Link to={`/listings/${r.listing_id}`} className="font-medium text-indigo-600 hover:underline">
                  #{r.listing_id} · {r.street_address}
                </Link>
              ),
            },
            { key: "loc", header: "District", render: (r) => `${r.district_name}, ${r.city_name}` },
            { key: "area", header: "Area", align: "right", render: (r) => `${r.area_sqm} m²` },
            { key: "price", header: "Asking Price", align: "right", render: (r) => formatAZN(r.asking_price) },
            {
              key: "ppsqm",
              header: "Price / m²",
              align: "right",
              render: (r) => <span className="font-semibold tabular-nums">{formatAZN(r.price_per_sqm)}</span>,
            },
            {
              key: "avg",
              header: "District Avg / m²",
              align: "right",
              render: (r) => <span className="text-slate-500 tabular-nums">{formatAZN(r.district_avg_price_per_sqm)}</span>,
            },
            {
              key: "prem",
              header: "Premium",
              align: "right",
              render: (r) => <span className="font-bold text-amber-600 tabular-nums">+{r.premium_pct}%</span>,
            },
          ]}
          data={overpricedQuery.data || []}
          rowKey={(r) => r.listing_id}
          loading={overpricedQuery.isLoading}
        />
      </section>

      {/* Q4: Active Listings Without Viewings */}
      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Active Listings With Zero Viewings (Q4)</h2>
          <p className="text-xs text-slate-500">Listings needing marketing attention, oldest first.</p>
        </div>
        <DataTable<NoViewingListing>
          columns={[
            {
              key: "listing",
              header: "Listing",
              render: (r) => (
                <Link to={`/listings/${r.listing_id}`} className="font-medium text-indigo-600 hover:underline">
                  #{r.listing_id} · {r.street_address}
                </Link>
              ),
            },
            { key: "type", header: "Type", render: (r) => <StatusBadge status={r.listing_type} /> },
            { key: "loc", header: "Location", render: (r) => `${r.district_name}, ${r.city_name}` },
            { key: "agent", header: "Agent", render: (r) => r.agent_name },
            { key: "price", header: "Asking Price", align: "right", render: (r) => formatAZN(r.asking_price) },
            { key: "listed", header: "Listed Date", render: (r) => formatDate(r.listed_date) },
            {
              key: "days",
              header: "Days Unviewed",
              align: "right",
              render: (r) => <span className="font-semibold text-rose-600 tabular-nums">{r.days_listed}d</span>,
            },
          ]}
          data={noViewingQuery.data?.items || []}
          rowKey={(r) => r.listing_id}
          loading={noViewingQuery.isLoading}
          page={noViewingQuery.data?.page}
          pageSize={noViewingQuery.data?.page_size}
          total={noViewingQuery.data?.total}
          totalPages={noViewingQuery.data?.total_pages}
          onPageChange={setNoViewingPage}
        />
      </section>
    </div>
  );
}
