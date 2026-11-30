import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CreditCard } from "lucide-react";
import { contractsApi } from "../api/contracts";
import { RecordPaymentModal } from "../components/domain/RecordPaymentModal";
import { StatusBadge } from "../components/ui/StatusBadge";
import { ErrorAlert } from "../components/ui/ToastContainer";
import { Payment } from "../types/payment";
import { extractErrorMessage } from "../utils/errors";
import { formatAZN, formatDate } from "../utils/format";

export function ContractDetailPage() {
  const { id } = useParams();
  const contractId = Number(id);
  const [payTarget, setPayTarget] = useState<Payment | null>(null);

  const contractQuery = useQuery({
    queryKey: ["contract", contractId],
    queryFn: () => contractsApi.get(contractId),
    enabled: Number.isFinite(contractId),
  });

  if (contractQuery.isLoading) return <div className="py-12 text-center text-slate-400">Loading contract...</div>;
  if (contractQuery.isError) return <ErrorAlert message={extractErrorMessage(contractQuery.error)} />;
  const ct = contractQuery.data;
  if (!ct) return null;

  return (
    <div className="space-y-6">
      <div>
        <Link to="/contracts" className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Contracts
        </Link>
        <div className="mt-1 flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl font-bold text-slate-900">
            Contract #{ct.contract_id} · {ct.street_address}
          </h1>
          <StatusBadge status={ct.contract_type} />
        </div>
        <p className="mt-1 text-sm text-slate-500">
          {ct.district_name}, {ct.city_name} · Signed {formatDate(ct.signed_date)} · Agent: {ct.agent_name} ·{" "}
          <Link to={`/listings/${ct.listing_id}`} className="text-indigo-600 hover:underline">
            Listing #{ct.listing_id}
          </Link>
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-semibold uppercase text-slate-500">
            {ct.contract_type === "SALE" ? "Buyer" : "Tenant"}
          </div>
          <Link to={`/clients/${ct.client_id}`} className="mt-1 block text-lg font-semibold text-indigo-600 hover:underline">
            {ct.client_name}
          </Link>
          <div className="text-xs text-slate-500">
            FIN: {ct.client_fin} · {ct.client_phone}
          </div>
        </div>

        {ct.sale_detail && (
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="text-xs font-semibold uppercase text-slate-500">Sale Terms (Accepted Offer #{ct.sale_detail.offer_id})</div>
            <div className="mt-1 text-xl font-bold text-slate-900 tabular-nums">
              {formatAZN(ct.sale_detail.offer_amount)}
            </div>
            <div className="mt-1 text-sm text-emerald-700 tabular-nums">
              Commission: <strong>{formatAZN(ct.sale_detail.commission_amount)}</strong>
            </div>
          </div>
        )}

        {ct.lease_detail && (
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="text-xs font-semibold uppercase text-slate-500">Lease Terms</div>
            <div className="mt-1 text-xl font-bold text-slate-900 tabular-nums">
              {formatAZN(ct.lease_detail.monthly_rent)} / mo
            </div>
            <div className="mt-1 text-xs text-slate-600">
              {formatDate(ct.lease_detail.start_date)} → {formatDate(ct.lease_detail.end_date)} · Deposit:{" "}
              <strong>{formatAZN(ct.lease_detail.deposit_amount)}</strong>
            </div>
          </div>
        )}

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-semibold uppercase text-slate-500">Installment Progress</div>
          <div className="mt-1 text-xl font-bold text-slate-900 tabular-nums">
            {ct.paid_installments} / {ct.total_installments} Paid
          </div>
          <div className="mt-1 text-xs text-rose-600">
            {ct.overdue_installments > 0 ? `${ct.overdue_installments} overdue` : "No overdue installments"}
          </div>
        </div>
      </div>

      {/* Installment Schedule */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-3 text-base font-semibold text-slate-900">
          Payment Installment Schedule ({ct.payments.length})
        </h2>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead>
              <tr className="text-left text-xs font-semibold uppercase text-slate-500">
                <th className="py-2 pr-4">Inst #</th>
                <th className="py-2 pr-4">Due Date</th>
                <th className="py-2 pr-4 text-right">Amount</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2 pr-4">Paid Date</th>
                <th className="py-2 pr-4">Method</th>
                <th className="py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ct.payments.map((p) => (
                <tr key={p.installment_no} className="hover:bg-slate-50">
                  <td className="py-2.5 pr-4 font-mono text-xs font-semibold">#{p.installment_no}</td>
                  <td className="py-2.5 pr-4">{formatDate(p.due_date)}</td>
                  <td className="py-2.5 pr-4 text-right font-semibold tabular-nums">{formatAZN(p.amount)}</td>
                  <td className="py-2.5 pr-4">
                    <StatusBadge
                      status={p.status}
                      label={p.status === "OVERDUE" ? `OVERDUE (${p.days_overdue}d)` : p.status}
                    />
                  </td>
                  <td className="py-2.5 pr-4">{formatDate(p.paid_date)}</td>
                  <td className="py-2.5 pr-4 text-xs text-slate-600">{p.method || "—"}</td>
                  <td className="py-2.5 text-right">
                    {p.status !== "PAID" ? (
                      <button
                        type="button"
                        onClick={() => setPayTarget(p)}
                        className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-700"
                      >
                        <CreditCard className="h-3.5 w-3.5" /> Record Payment
                      </button>
                    ) : (
                      <span className="text-xs text-slate-400">Settled</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <RecordPaymentModal
        open={Boolean(payTarget)}
        onClose={() => setPayTarget(null)}
        target={
          payTarget
            ? {
                contract_id: ct.contract_id,
                installment_no: payTarget.installment_no,
                amount: payTarget.amount,
                due_date: payTarget.due_date,
                client_name: ct.client_name,
              }
            : null
        }
      />
    </div>
  );
}
