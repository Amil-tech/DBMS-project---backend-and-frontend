import React from "react";

const VARIANT_MAP: Record<string, string> = {
  ACTIVE: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  UNDER_OFFER: "bg-amber-50 text-amber-700 ring-amber-600/20",
  CLOSED: "bg-slate-100 text-slate-700 ring-slate-500/20",
  WITHDRAWN: "bg-zinc-100 text-zinc-600 ring-zinc-500/20",
  SALE: "bg-indigo-50 text-indigo-700 ring-indigo-600/20",
  RENT: "bg-cyan-50 text-cyan-700 ring-cyan-600/20",
  LEASE: "bg-cyan-50 text-cyan-700 ring-cyan-600/20",
  APARTMENT: "bg-blue-50 text-blue-700 ring-blue-600/20",
  HOUSE: "bg-teal-50 text-teal-700 ring-teal-600/20",
  COMMERCIAL: "bg-purple-50 text-purple-700 ring-purple-600/20",
  SCHEDULED: "bg-sky-50 text-sky-700 ring-sky-600/20",
  DONE: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  CANCELLED: "bg-rose-50 text-rose-700 ring-rose-600/20",
  PENDING: "bg-amber-50 text-amber-700 ring-amber-600/20",
  ACCEPTED: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  REJECTED: "bg-rose-50 text-rose-700 ring-rose-600/20",
  PAID: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  OVERDUE: "bg-rose-50 text-rose-700 ring-rose-600/20",
  UPCOMING: "bg-slate-100 text-slate-700 ring-slate-500/20",
  ACTIVE_AGENT: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  INACTIVE_AGENT: "bg-rose-50 text-rose-700 ring-rose-600/20",
};

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  const cls = VARIANT_MAP[status] || "bg-slate-100 text-slate-700 ring-slate-500/20";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${cls}`}
    >
      {label || status.replace(/_/g, " ")}
    </span>
  );
}
