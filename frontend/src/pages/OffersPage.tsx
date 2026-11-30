import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { offersApi } from "../api/offers";
import { AcceptOfferModal } from "../components/domain/AcceptOfferModal";
import { OfferFormModal } from "../components/domain/OfferFormModal";
import { Column, DataTable } from "../components/ui/DataTable";
import { StatusBadge } from "../components/ui/StatusBadge";
import { useToast } from "../context/ToastContext";
import { Offer } from "../types/offer";
import { formatAZN, formatDate } from "../utils/format";

export function OffersPage() {
  const qc = useQueryClient();
  const { pushSuccess, pushError } = useToast();

  const [status, setStatus] = useState("PENDING");
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [acceptTarget, setAcceptTarget] = useState<Offer | null>(null);

  const offersQuery = useQuery({
    queryKey: ["offers", { status, page }],
    queryFn: () =>
      offersApi.list({
        status: status || undefined,
        page,
        page_size: 20,
      }),
  });

  const transitionMutation = useMutation({
    mutationFn: ({ offerId, action }: { offerId: number; action: "reject" | "withdraw" }) =>
      action === "reject" ? offersApi.reject(offerId) : offersApi.withdraw(offerId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["offers"] });
      qc.invalidateQueries({ queryKey: ["listings"] });
      pushSuccess("Offer status updated");
    },
    onError: (err) => pushError("Failed to update offer", err),
  });

  const columns: Column<Offer>[] = [
    {
      key: "id",
      header: "Offer",
      render: (o) => <span className="font-mono text-xs text-slate-500">#{o.offer_id}</span>,
    },
    {
      key: "listing",
      header: "Sale Listing",
      render: (o) => (
        <Link to={`/listings/${o.listing_id}`} className="text-indigo-600 hover:underline">
          <div className="font-medium">#{o.listing_id} · {o.street_address}</div>
          <div className="text-xs text-slate-500">
            {o.district_name} · Asking {formatAZN(o.asking_price)}
          </div>
        </Link>
      ),
    },
    {
      key: "client",
      header: "Buyer",
      render: (o) => (
        <Link to={`/clients/${o.client_id}`} className="hover:underline">
          <div className="font-medium text-slate-900">{o.client_name}</div>
          <div className="font-mono text-xs text-slate-400">{o.client_fin}</div>
        </Link>
      ),
    },
    {
      key: "amount",
      header: "Offer Amount",
      align: "right",
      render: (o) => <span className="font-bold text-slate-900 tabular-nums">{formatAZN(o.amount)}</span>,
    },
    {
      key: "date",
      header: "Offer Date",
      render: (o) => <span>{formatDate(o.offer_date)}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (o) => <StatusBadge status={o.status} />,
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (o) =>
        o.status === "PENDING" ? (
          <div className="inline-flex gap-1.5">
            <button
              type="button"
              onClick={() => setAcceptTarget(o)}
              className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-700"
            >
              <CheckCircle2 className="h-3.5 w-3.5" /> Accept
            </button>
            <button
              type="button"
              onClick={() => transitionMutation.mutate({ offerId: o.offer_id, action: "reject" })}
              className="rounded-md border border-rose-200 px-2 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50"
            >
              Reject
            </button>
            <button
              type="button"
              onClick={() => transitionMutation.mutate({ offerId: o.offer_id, action: "withdraw" })}
              className="rounded-md border border-slate-200 px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              Withdraw
            </button>
          </div>
        ) : (
          <span className="text-xs text-slate-400">—</span>
        ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Sale Offers Queue</h1>
          <p className="text-sm text-slate-500">
            Review incoming offers on SALE listings and accept atomically to close sales (FR6, FR7).
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" /> Record Offer
        </button>
      </div>

      <div className="flex gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
        {(["PENDING", "ACCEPTED", "REJECTED", "WITHDRAWN", ""] as const).map((st) => (
          <button
            key={st || "ALL"}
            type="button"
            onClick={() => {
              setStatus(st);
              setPage(1);
            }}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
              status === st ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            {st || "ALL OFFERS"}
          </button>
        ))}
      </div>

      <DataTable
        columns={columns}
        data={offersQuery.data?.items || []}
        rowKey={(o) => o.offer_id}
        loading={offersQuery.isLoading}
        page={offersQuery.data?.page}
        pageSize={offersQuery.data?.page_size}
        total={offersQuery.data?.total}
        totalPages={offersQuery.data?.total_pages}
        onPageChange={setPage}
      />

      <OfferFormModal open={createOpen} onClose={() => setCreateOpen(false)} />
      <AcceptOfferModal
        open={Boolean(acceptTarget)}
        onClose={() => setAcceptTarget(null)}
        offer={acceptTarget}
      />
    </div>
  );
}
