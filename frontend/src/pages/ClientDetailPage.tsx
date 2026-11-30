import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Trash2 } from "lucide-react";
import { clientsApi } from "../api/clients";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { StatusBadge } from "../components/ui/StatusBadge";
import { ErrorAlert } from "../components/ui/ToastContainer";
import { useToast } from "../context/ToastContext";
import { extractErrorMessage } from "../utils/errors";
import { formatAZN, formatDate, formatDateTime } from "../utils/format";

export function ClientDetailPage() {
  const { id } = useParams();
  const clientId = Number(id);
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { pushSuccess, pushError } = useToast();

  const [tab, setTab] = useState<"properties" | "viewings" | "offers" | "contracts">("properties");
  const [deleteConfirm, setDeleteConfirm] = useState(false);

  const clientQuery = useQuery({
    queryKey: ["client", clientId],
    queryFn: () => clientsApi.get(clientId),
    enabled: Number.isFinite(clientId),
  });

  const deleteMutation = useMutation({
    mutationFn: () => clientsApi.delete(clientId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["clients"] });
      pushSuccess("Client deleted");
      navigate("/clients");
    },
    onError: (err) => {
      setDeleteConfirm(false);
      pushError("Cannot delete client", err);
    },
  });

  if (clientQuery.isLoading) return <div className="py-12 text-center text-slate-400">Loading client...</div>;
  if (clientQuery.isError) return <ErrorAlert message={extractErrorMessage(clientQuery.error)} />;
  const c = clientQuery.data;
  if (!c) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link to="/clients" className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Clients
          </Link>
          <div className="mt-1 flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900">
              {c.first_name} {c.last_name}
            </h1>
            <span className="rounded bg-slate-200 px-2 py-0.5 font-mono text-xs font-semibold text-slate-800">
              FIN: {c.fin_code}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            {c.phone} · {c.email || "No email"} · Registered {formatDate(c.registered_at)}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setDeleteConfirm(true)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm font-medium text-rose-700 hover:bg-rose-100"
        >
          <Trash2 className="h-4 w-4" /> Delete Client
        </button>
      </div>

      {/* Role Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {(
          [
            ["properties", `Owned Properties (${c.owned_properties.length})`],
            ["viewings", `Viewings (${c.viewings.length})`],
            ["offers", `Offers (${c.offers.length})`],
            ["contracts", `Contracts (${c.contracts.length})`],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`rounded-lg px-3.5 py-2 text-sm font-medium ${
              tab === k ? "bg-indigo-600 text-white" : "bg-white text-slate-600 hover:bg-slate-100"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        {tab === "properties" && (
          <div className="space-y-2">
            {c.owned_properties.length === 0 ? (
              <p className="text-sm text-slate-500">No owned properties.</p>
            ) : (
              c.owned_properties.map((p) => (
                <Link
                  key={p.property_id}
                  to={`/properties/${p.property_id}`}
                  className="flex items-center justify-between rounded-lg border border-slate-100 p-3 hover:bg-indigo-50/40"
                >
                  <div>
                    <div className="font-medium text-slate-900">{p.street_address}</div>
                    <div className="text-xs text-slate-500">
                      {p.district_name}, {p.city_name} · {p.area_sqm} m²
                    </div>
                  </div>
                  <StatusBadge status={p.property_type} />
                </Link>
              ))
            )}
          </div>
        )}

        {tab === "viewings" && (
          <div className="space-y-2">
            {c.viewings.length === 0 ? (
              <p className="text-sm text-slate-500">No viewings recorded.</p>
            ) : (
              c.viewings.map((v) => (
                <Link
                  key={v.viewing_id}
                  to={`/listings/${v.listing_id}`}
                  className="flex items-center justify-between rounded-lg border border-slate-100 p-3 hover:bg-indigo-50/40"
                >
                  <div>
                    <div className="font-medium text-slate-900">{v.street_address}</div>
                    <div className="text-xs text-slate-500">
                      {formatDateTime(v.scheduled_at)} · Agent: {v.agent_name}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {v.rating && <span className="text-xs font-medium text-amber-600">{v.rating}/5 ★</span>}
                    <StatusBadge status={v.status} />
                  </div>
                </Link>
              ))
            )}
          </div>
        )}

        {tab === "offers" && (
          <div className="space-y-2">
            {c.offers.length === 0 ? (
              <p className="text-sm text-slate-500">No offers submitted.</p>
            ) : (
              c.offers.map((o) => (
                <Link
                  key={o.offer_id}
                  to={`/listings/${o.listing_id}`}
                  className="flex items-center justify-between rounded-lg border border-slate-100 p-3 hover:bg-indigo-50/40"
                >
                  <div>
                    <div className="font-medium text-slate-900">{o.street_address}</div>
                    <div className="text-xs text-slate-500">Offered on {formatDate(o.offer_date)}</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-slate-900 tabular-nums">{formatAZN(o.amount)}</span>
                    <StatusBadge status={o.status} />
                  </div>
                </Link>
              ))
            )}
          </div>
        )}

        {tab === "contracts" && (
          <div className="space-y-2">
            {c.contracts.length === 0 ? (
              <p className="text-sm text-slate-500">No signed contracts.</p>
            ) : (
              c.contracts.map((ct) => (
                <Link
                  key={ct.contract_id}
                  to={`/contracts/${ct.contract_id}`}
                  className="flex items-center justify-between rounded-lg border border-slate-100 p-3 hover:bg-indigo-50/40"
                >
                  <div>
                    <div className="font-medium text-slate-900">
                      Contract #{ct.contract_id} · {ct.street_address}
                    </div>
                    <div className="text-xs text-slate-500">Signed {formatDate(ct.signed_date)}</div>
                  </div>
                  <StatusBadge status={ct.contract_type} />
                </Link>
              ))
            )}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={deleteConfirm}
        title={`Delete Client ${c.first_name} ${c.last_name}?`}
        description="Clients referenced by properties, viewings, offers, or contracts cannot be deleted (ON DELETE RESTRICT)."
        confirmLabel="Delete Client"
        variant="danger"
        loading={deleteMutation.isPending}
        onConfirm={() => deleteMutation.mutate()}
        onCancel={() => setDeleteConfirm(false)}
      />
    </div>
  );
}
