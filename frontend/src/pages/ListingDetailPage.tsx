import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CalendarPlus,
  CheckCircle2,
  Edit3,
  FileText,
  HandCoins,
  KeyRound,
  XCircle,
} from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { listingsApi } from "../api/listings";
import { offersApi } from "../api/offers";
import { AcceptOfferModal } from "../components/domain/AcceptOfferModal";
import { CreateLeaseModal } from "../components/domain/CreateLeaseModal";
import { OfferFormModal } from "../components/domain/OfferFormModal";
import { PriceChangeModal } from "../components/domain/PriceChangeModal";
import { ViewingFormModal } from "../components/domain/ViewingFormModal";
import { ViewingOutcomeModal } from "../components/domain/ViewingOutcomeModal";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { StatusBadge } from "../components/ui/StatusBadge";
import { ErrorAlert } from "../components/ui/ToastContainer";
import { useToast } from "../context/ToastContext";
import { Offer } from "../types/offer";
import { extractErrorMessage } from "../utils/errors";
import { formatAZN, formatDate, formatDateTime } from "../utils/format";

export function ListingDetailPage() {
  const { id } = useParams();
  const listingId = Number(id);
  const qc = useQueryClient();
  const { pushSuccess, pushError } = useToast();

  const [priceOpen, setPriceOpen] = useState(false);
  const [withdrawConfirm, setWithdrawConfirm] = useState(false);
  const [viewingOpen, setViewingOpen] = useState(false);
  const [viewingOutcome, setViewingOutcome] = useState<{
    viewing_id: number;
    listing_id: number;
    status: string;
    rating: number | null;
  } | null>(null);
  const [offerOpen, setOfferOpen] = useState(false);
  const [acceptOffer, setAcceptOffer] = useState<Offer | null>(null);
  const [leaseOpen, setLeaseOpen] = useState(false);

  const detailQuery = useQuery({
    queryKey: ["listing", listingId],
    queryFn: () => listingsApi.get(listingId),
    enabled: Number.isFinite(listingId),
  });

  const withdrawMutation = useMutation({
    mutationFn: () => listingsApi.withdraw(listingId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["listing", listingId] });
      qc.invalidateQueries({ queryKey: ["listings"] });
      pushSuccess("Listing withdrawn");
      setWithdrawConfirm(false);
    },
    onError: (err) => pushError("Failed to withdraw listing", err),
  });

  const offerActionMutation = useMutation({
    mutationFn: ({ offerId, action }: { offerId: number; action: "reject" | "withdraw" }) =>
      action === "reject" ? offersApi.reject(offerId) : offersApi.withdraw(offerId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["listing", listingId] });
      qc.invalidateQueries({ queryKey: ["offers"] });
      qc.invalidateQueries({ queryKey: ["listings"] });
      pushSuccess("Offer updated");
    },
    onError: (err) => pushError("Failed to update offer", err),
  });

  if (detailQuery.isLoading) return <div className="py-12 text-center text-slate-400">Loading listing...</div>;
  if (detailQuery.isError) return <ErrorAlert message={extractErrorMessage(detailQuery.error)} />;
  const l = detailQuery.data;
  if (!l) return null;

  const isOpen = l.status === "ACTIVE" || l.status === "UNDER_OFFER";
  const priceChartData = [
    ...l.price_history.map((h) => ({
      date: formatDateTime(h.changed_at),
      price: Number(h.new_price),
    })),
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link to="/listings" className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Listings
          </Link>
          <div className="mt-1 flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900">
              Listing #{l.listing_id} · {l.street_address}
            </h1>
            <StatusBadge status={l.listing_type} />
            <StatusBadge status={l.status} />
          </div>
          <p className="mt-1 text-sm text-slate-500">
            {l.district_name}, {l.city_name} · Property{" "}
            <Link to={`/properties/${l.property_id}`} className="font-medium text-indigo-600 hover:underline">
              #{l.property_id}
            </Link>{" "}
            · Agent: {l.agent_name} ({l.office_name})
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {isOpen && (
            <>
              <button
                type="button"
                onClick={() => setPriceOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <Edit3 className="h-4 w-4" /> Change Price
              </button>
              <button
                type="button"
                onClick={() => setViewingOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <CalendarPlus className="h-4 w-4" /> Schedule Viewing
              </button>
              {l.listing_type === "SALE" && (
                <button
                  type="button"
                  onClick={() => setOfferOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                >
                  <HandCoins className="h-4 w-4" /> Record Offer
                </button>
              )}
              {l.listing_type === "RENT" && (
                <button
                  type="button"
                  onClick={() => setLeaseOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-emerald-700"
                >
                  <KeyRound className="h-4 w-4" /> Sign Lease
                </button>
              )}
              <button
                type="button"
                onClick={() => setWithdrawConfirm(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm font-medium text-rose-700 hover:bg-rose-100"
              >
                <XCircle className="h-4 w-4" /> Withdraw
              </button>
            </>
          )}
          {l.contract && (
            <Link
              to={`/contracts/${l.contract.contract_id}`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              <FileText className="h-4 w-4" /> View Contract #{l.contract.contract_id}
            </Link>
          )}
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-slate-500">Asking Price</div>
          <div className="mt-1 text-xl font-bold text-slate-900 tabular-nums">{formatAZN(l.asking_price)}</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-slate-500">Price / m²</div>
          <div className="mt-1 text-xl font-bold text-slate-900 tabular-nums">{formatAZN(l.price_per_sqm)}</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-slate-500">Listed Date</div>
          <div className="mt-1 text-lg font-semibold text-slate-900">{formatDate(l.listed_date)}</div>
          <div className="text-xs text-slate-500">{l.days_on_market} days on market</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-slate-500">Property Owner</div>
          {l.property_detail?.owner_id ? (
            <Link
              to={`/clients/${l.property_detail.owner_id}`}
              className="mt-1 block text-base font-semibold text-indigo-600 hover:underline"
            >
              {l.property_detail.owner_name}
            </Link>
          ) : (
            <div className="mt-1 text-base font-semibold">—</div>
          )}
          <div className="text-xs text-slate-500">
            {l.property_type} · {l.area_sqm} m²
          </div>
        </div>
      </div>

      {/* Price History */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-3 text-base font-semibold text-slate-900">
          Price Change History ({l.price_history.length})
        </h2>
        {l.price_history.length === 0 ? (
          <p className="text-sm text-slate-500">No asking price adjustments have been made on this listing.</p>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={priceChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v: number) => [formatAZN(v), "New Price"]} />
                  <Line type="monotone" dataKey="price" stroke="#4f46e5" strokeWidth={2} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead>
                  <tr className="text-left text-xs font-semibold uppercase text-slate-500">
                    <th className="py-2 pr-3">Changed At</th>
                    <th className="py-2 pr-3 text-right">Old Price</th>
                    <th className="py-2 text-right">New Price</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {l.price_history.map((h) => (
                    <tr key={h.history_id}>
                      <td className="py-2 pr-3 text-xs text-slate-600">{formatDateTime(h.changed_at)}</td>
                      <td className="py-2 pr-3 text-right text-slate-500 tabular-nums">{formatAZN(h.old_price)}</td>
                      <td className="py-2 text-right font-semibold text-slate-900 tabular-nums">
                        {formatAZN(h.new_price)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Offers (for SALE listings) */}
      {l.listing_type === "SALE" && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-3 text-base font-semibold text-slate-900">Offers ({l.offers.length})</h2>
          {l.offers.length === 0 ? (
            <p className="text-sm text-slate-500">No offers submitted yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead>
                  <tr className="text-left text-xs font-semibold uppercase text-slate-500">
                    <th className="py-2 pr-4">Offer #</th>
                    <th className="py-2 pr-4">Buyer</th>
                    <th className="py-2 pr-4">Date</th>
                    <th className="py-2 pr-4 text-right">Amount</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {l.offers.map((o) => (
                    <tr key={o.offer_id}>
                      <td className="py-2.5 pr-4 font-mono text-xs text-slate-500">#{o.offer_id}</td>
                      <td className="py-2.5 pr-4">
                        <Link to={`/clients/${o.client_id}`} className="font-medium text-indigo-600 hover:underline">
                          {o.client_name}
                        </Link>{" "}
                        <span className="text-xs text-slate-400">({o.client_fin})</span>
                      </td>
                      <td className="py-2.5 pr-4 text-slate-600">{formatDate(o.offer_date)}</td>
                      <td className="py-2.5 pr-4 text-right font-semibold tabular-nums">{formatAZN(o.amount)}</td>
                      <td className="py-2.5 pr-4">
                        <StatusBadge status={o.status} />
                      </td>
                      <td className="py-2.5 text-right">
                        {o.status === "PENDING" && (
                          <div className="inline-flex gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                setAcceptOffer({
                                  ...o,
                                  listing_id: l.listing_id,
                                  agent_id: l.agent_id,
                                  agent_name: l.agent_name,
                                  street_address: l.street_address,
                                  asking_price: l.asking_price,
                                } as Offer)
                              }
                              className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-700"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" /> Accept
                            </button>
                            <button
                              type="button"
                              onClick={() => offerActionMutation.mutate({ offerId: o.offer_id, action: "reject" })}
                              className="rounded-md border border-rose-200 px-2 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50"
                            >
                              Reject
                            </button>
                            <button
                              type="button"
                              onClick={() => offerActionMutation.mutate({ offerId: o.offer_id, action: "withdraw" })}
                              className="rounded-md border border-slate-200 px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                            >
                              Withdraw
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Viewings */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-3 text-base font-semibold text-slate-900">Viewings ({l.viewings.length})</h2>
        {l.viewings.length === 0 ? (
          <p className="text-sm text-slate-500">No viewings scheduled for this listing.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead>
                <tr className="text-left text-xs font-semibold uppercase text-slate-500">
                  <th className="py-2 pr-4">Scheduled</th>
                  <th className="py-2 pr-4">Client</th>
                  <th className="py-2 pr-4">Conducting Agent</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Rating</th>
                  <th className="py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {l.viewings.map((v) => (
                  <tr key={v.viewing_id}>
                    <td className="py-2.5 pr-4">{formatDateTime(v.scheduled_at)}</td>
                    <td className="py-2.5 pr-4">
                      <Link to={`/clients/${v.client_id}`} className="font-medium text-indigo-600 hover:underline">
                        {v.client_name}
                      </Link>
                      <div className="text-xs text-slate-400">{v.client_phone}</div>
                    </td>
                    <td className="py-2.5 pr-4 text-slate-700">{v.agent_name}</td>
                    <td className="py-2.5 pr-4">
                      <StatusBadge status={v.status} />
                    </td>
                    <td className="py-2.5 pr-4">{v.rating ? `${v.rating} / 5 ★` : "—"}</td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          setViewingOutcome({
                            viewing_id: v.viewing_id,
                            listing_id: l.listing_id,
                            status: v.status,
                            rating: v.rating,
                          })
                        }
                        className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Update Outcome
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modals */}
      <PriceChangeModal
        open={priceOpen}
        onClose={() => setPriceOpen(false)}
        listingId={l.listing_id}
        currentPrice={l.asking_price}
      />
      <ViewingFormModal
        open={viewingOpen}
        onClose={() => setViewingOpen(false)}
        presetListingId={l.listing_id}
        presetListingLabel={`#${l.listing_id} · ${l.street_address} (${l.listing_type})`}
      />
      <ViewingOutcomeModal
        open={Boolean(viewingOutcome)}
        onClose={() => setViewingOutcome(null)}
        viewing={viewingOutcome}
      />
      <OfferFormModal
        open={offerOpen}
        onClose={() => setOfferOpen(false)}
        presetListingId={l.listing_id}
        presetListingLabel={`#${l.listing_id} · ${l.street_address} (SALE)`}
      />
      <AcceptOfferModal
        open={Boolean(acceptOffer)}
        onClose={() => setAcceptOffer(null)}
        offer={acceptOffer}
      />
      <CreateLeaseModal
        open={leaseOpen}
        onClose={() => setLeaseOpen(false)}
        presetListingId={l.listing_id}
        presetListingLabel={`#${l.listing_id} · ${l.street_address} (RENT)`}
        presetMonthlyRent={l.asking_price}
      />
      <ConfirmDialog
        open={withdrawConfirm}
        title={`Withdraw Listing #${l.listing_id}?`}
        description="This marks the listing as WITHDRAWN with today's closing date. The property will become available for future listings."
        confirmLabel="Withdraw Listing"
        variant="danger"
        loading={withdrawMutation.isPending}
        onConfirm={() => withdrawMutation.mutate()}
        onCancel={() => setWithdrawConfirm(false)}
      />
    </div>
  );
}
