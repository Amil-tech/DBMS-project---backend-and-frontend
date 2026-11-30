import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { viewingsApi } from "../api/viewings";
import { ViewingFormModal } from "../components/domain/ViewingFormModal";
import { ViewingOutcomeModal } from "../components/domain/ViewingOutcomeModal";
import { Column, DataTable } from "../components/ui/DataTable";
import { StatusBadge } from "../components/ui/StatusBadge";
import { useRole } from "../context/RoleContext";
import { Viewing } from "../types/viewing";
import { formatDateTime } from "../utils/format";

export function ViewingsPage() {
  const { activeAgentId } = useRole();
  const [onlyMine, setOnlyMine] = useState(false);
  const [status, setStatus] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);

  const [createOpen, setCreateOpen] = useState(false);
  const [outcomeTarget, setOutcomeTarget] = useState<Viewing | null>(null);

  const viewingsQuery = useQuery({
    queryKey: ["viewings", { onlyMine, activeAgentId, status, fromDate, toDate, page }],
    queryFn: () =>
      viewingsApi.list({
        agent_id: onlyMine && activeAgentId ? activeAgentId : undefined,
        status: status || undefined,
        from_date: fromDate ? `${fromDate}T00:00:00` : undefined,
        to_date: toDate ? `${toDate}T23:59:59` : undefined,
        page,
        page_size: 20,
      }),
  });

  const columns: Column<Viewing>[] = [
    {
      key: "id",
      header: "ID",
      render: (v) => <span className="font-mono text-xs text-slate-500">#{v.viewing_id}</span>,
    },
    {
      key: "scheduled_at",
      header: "Scheduled At",
      render: (v) => <span className="font-medium text-slate-900">{formatDateTime(v.scheduled_at)}</span>,
    },
    {
      key: "listing",
      header: "Listing & Location",
      render: (v) => (
        <Link to={`/listings/${v.listing_id}`} className="text-indigo-600 hover:underline">
          <div className="font-medium">#{v.listing_id} · {v.street_address}</div>
          <div className="text-xs text-slate-500">
            {v.district_name}, {v.city_name} · {v.listing_type}
          </div>
        </Link>
      ),
    },
    {
      key: "client",
      header: "Client",
      render: (v) => (
        <Link to={`/clients/${v.client_id}`} className="hover:underline">
          <div className="font-medium text-slate-900">{v.client_name}</div>
          <div className="text-xs text-slate-400">{v.client_phone}</div>
        </Link>
      ),
    },
    {
      key: "agent",
      header: "Conducting Agent",
      render: (v) => <span>{v.agent_name}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (v) => <StatusBadge status={v.status} />,
    },
    {
      key: "rating",
      header: "Rating",
      align: "center",
      render: (v) => (v.rating ? <span className="font-medium text-amber-600">{v.rating} / 5 ★</span> : "—"),
    },
    {
      key: "action",
      header: "Outcome",
      align: "right",
      render: (v) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setOutcomeTarget(v);
          }}
          className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          Update Outcome
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Viewings Schedule</h1>
          <p className="text-sm text-slate-500">
            Ternary appointments linking listing, prospective client, and conducting agent (FR5, BR6).
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" /> Schedule Viewing
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All Statuses</option>
          <option value="SCHEDULED">SCHEDULED</option>
          <option value="DONE">DONE</option>
          <option value="CANCELLED">CANCELLED</option>
        </select>
        <input
          type="date"
          value={fromDate}
          onChange={(e) => {
            setFromDate(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <input
          type="date"
          value={toDate}
          onChange={(e) => {
            setToDate(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        {activeAgentId && (
          <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={onlyMine}
              onChange={(e) => {
                setOnlyMine(e.target.checked);
                setPage(1);
              }}
              className="rounded border-slate-300 text-indigo-600"
            />
            My Viewings Only
          </label>
        )}
      </div>

      <DataTable
        columns={columns}
        data={viewingsQuery.data?.items || []}
        rowKey={(v) => v.viewing_id}
        loading={viewingsQuery.isLoading}
        page={viewingsQuery.data?.page}
        pageSize={viewingsQuery.data?.page_size}
        total={viewingsQuery.data?.total}
        totalPages={viewingsQuery.data?.total_pages}
        onPageChange={setPage}
      />

      <ViewingFormModal open={createOpen} onClose={() => setCreateOpen(false)} />
      <ViewingOutcomeModal
        open={Boolean(outcomeTarget)}
        onClose={() => setOutcomeTarget(null)}
        viewing={outcomeTarget}
      />
    </div>
  );
}
