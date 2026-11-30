import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  Building,
  CalendarClock,
  DollarSign,
  FileCheck2,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { agentsApi } from "../api/agents";
import { analyticsApi } from "../api/analytics";
import { paymentsApi } from "../api/payments";
import { KpiCard } from "../components/ui/KpiCard";
import { ErrorAlert } from "../components/ui/ToastContainer";
import { extractErrorMessage } from "../utils/errors";
import { formatAZN, formatNumber } from "../utils/format";

export function DashboardPage() {
  const dashQuery = useQuery({
    queryKey: ["analytics", "dashboard"],
    queryFn: () => analyticsApi.dashboard(),
  });

  const salesChartQuery = useQuery({
    queryKey: ["analytics", "sales-summary", "month"],
    queryFn: () => analyticsApi.salesSummary({ group_by: "month" }),
  });

  const debtorsQuery = useQuery({
    queryKey: ["payments", "top-debtors", 5],
    queryFn: () => paymentsApi.topDebtors(5),
  });

  const perfQuery = useQuery({
    queryKey: ["agents", "performance", "top5"],
    queryFn: () => agentsApi.performance({ is_active: true, sort_by: "total_sales_volume" }),
  });

  if (dashQuery.isError) {
    return <ErrorAlert message={extractErrorMessage(dashQuery.error)} />;
  }

  const d = dashQuery.data;
  const chartData = (salesChartQuery.data || []).slice(-12).map((row) => ({
    period: row.period,
    volumeM: Number((Number(row.total_volume) / 1_000_000).toFixed(2)),
    sales: row.sales_count,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Agency Dashboard</h1>
          <p className="text-sm text-slate-500">
            Live overview of open market inventory, {d?.year ?? ""} sales, leases, and overdue collections.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            to="/listings"
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Browse Open Market
          </Link>
          <Link
            to="/payments"
            className="rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Overdue Collections
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <KpiCard
          title="Open Listings"
          value={d ? formatNumber(d.total_open_listings) : "—"}
          subtitle={d ? `${d.open_sale_listings} Sale · ${d.open_rent_listings} Rent` : ""}
          icon={<Building className="h-5 w-5" />}
          tone="indigo"
        />
        <KpiCard
          title={`${d?.year ?? ""} Sales Volume`}
          value={d ? formatAZN(d.sales_volume) : "—"}
          subtitle={d ? `${formatNumber(d.sales_count)} completed sales` : ""}
          icon={<TrendingUp className="h-5 w-5" />}
          tone="emerald"
        />
        <KpiCard
          title={`${d?.year ?? ""} Earned Commission`}
          value={d ? formatAZN(d.sales_commission) : "—"}
          subtitle="Snapshot commission at closing"
          icon={<DollarSign className="h-5 w-5" />}
          tone="cyan"
        />
        <KpiCard
          title="Active Leases"
          value={d ? formatNumber(d.active_leases_count) : "—"}
          subtitle="Current active rental contracts"
          icon={<FileCheck2 className="h-5 w-5" />}
          tone="indigo"
        />
        <KpiCard
          title="Overdue Payments"
          value={d ? formatAZN(d.overdue_payments_amount) : "—"}
          subtitle={d ? `${formatNumber(d.overdue_payments_count)} unpaid past-due installments` : ""}
          icon={<AlertTriangle className="h-5 w-5" />}
          tone="rose"
        />
        <KpiCard
          title="Scheduled Viewings"
          value={d ? formatNumber(d.scheduled_viewings_count) : "—"}
          subtitle="Upcoming client property viewings"
          icon={<CalendarClock className="h-5 w-5" />}
          tone="amber"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Monthly Sales Volume (Last 12 Months)</h2>
              <p className="text-xs text-slate-500">Millions AZN from completed sale contracts</p>
            </div>
            <Link to="/analytics" className="text-xs font-medium text-indigo-600 hover:text-indigo-700">
              Full Analytics →
            </Link>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="period" tick={{ fontSize: 11, fill: "#64748b" }} />
                <YAxis tick={{ fontSize: 11, fill: "#64748b" }} unit="M" />
                <Tooltip formatter={(v: number) => [`${v}M AZN`, "Volume"]} />
                <Bar dataKey="volumeM" fill="#4f46e5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Top Overdue Debtors</h2>
            <Link to="/payments" className="text-xs font-medium text-rose-600 hover:text-rose-700">
              View All →
            </Link>
          </div>
          <div className="space-y-3">
            {debtorsQuery.data?.map((deb) => (
              <div
                key={deb.client_id}
                className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2.5"
              >
                <div className="min-w-0">
                  <Link
                    to={`/clients/${deb.client_id}`}
                    className="block truncate text-sm font-medium text-slate-900 hover:text-indigo-600"
                  >
                    {deb.client_name}
                  </Link>
                  <div className="text-xs text-slate-500">
                    {deb.client_phone} · {deb.longest_delay_days}d delay
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold text-rose-600 tabular-nums">
                    {formatAZN(deb.total_overdue)}
                  </div>
                  <div className="text-[11px] text-slate-500">{deb.overdue_payments} inst.</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">Top Performing Active Agents</h2>
          <Link to="/agents" className="text-xs font-medium text-indigo-600 hover:text-indigo-700">
            All Agents & Hierarchy →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead>
              <tr className="text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-2 pr-4">Agent</th>
                <th className="py-2 pr-4">Office</th>
                <th className="py-2 pr-4 text-right">Open Listings</th>
                <th className="py-2 pr-4 text-right">Sales</th>
                <th className="py-2 pr-4 text-right">Leases</th>
                <th className="py-2 pr-4 text-right">Sales Volume</th>
                <th className="py-2 text-right">Avg Rating</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(perfQuery.data || []).slice(0, 6).map((a) => (
                <tr key={a.agent_id} className="hover:bg-slate-50">
                  <td className="py-2.5 pr-4 font-medium text-slate-900">{a.agent_name}</td>
                  <td className="py-2.5 pr-4 text-slate-600">{a.office_name}</td>
                  <td className="py-2.5 pr-4 text-right tabular-nums">{a.active_listings}</td>
                  <td className="py-2.5 pr-4 text-right tabular-nums">{a.sales_count}</td>
                  <td className="py-2.5 pr-4 text-right tabular-nums">{a.leases_count}</td>
                  <td className="py-2.5 pr-4 text-right font-semibold tabular-nums">
                    {formatAZN(a.total_sales_volume)}
                  </td>
                  <td className="py-2.5 text-right tabular-nums">{a.avg_viewing_rating ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
