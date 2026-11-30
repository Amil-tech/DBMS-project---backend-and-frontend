import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CreditCard, Search } from "lucide-react";
import { Link } from "react-router-dom";
import { paymentsApi } from "../api/payments";
import { RecordPaymentModal } from "../components/domain/RecordPaymentModal";
import { Column, DataTable } from "../components/ui/DataTable";
import { StatusBadge } from "../components/ui/StatusBadge";
import { OverduePayment, Payment, TopDebtor } from "../types/payment";
import { formatAZN, formatDate } from "../utils/format";

export function PaymentsPage() {
  const [tab, setTab] = useState<"overdue" | "debtors" | "all">("overdue");
  const [search, setSearch] = useState("");
  const [contractType, setContractType] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);

  const [payTarget, setPayTarget] = useState<{
    contract_id: number;
    installment_no: number;
    amount: string;
    due_date: string;
    client_name?: string | null;
  } | null>(null);

  const overdueQuery = useQuery({
    queryKey: ["payments", "overdue", { search, contractType, page }],
    queryFn: () =>
      paymentsApi.listOverdue({
        search: search.trim() || undefined,
        contract_type: contractType || undefined,
        page,
        page_size: 20,
      }),
    enabled: tab === "overdue",
  });

  const debtorsQuery = useQuery({
    queryKey: ["payments", "debtors"],
    queryFn: () => paymentsApi.topDebtors(50),
    enabled: tab === "debtors",
  });

  const allQuery = useQuery({
    queryKey: ["payments", "all", { statusFilter, page }],
    queryFn: () =>
      paymentsApi.list({
        status: statusFilter || undefined,
        page,
        page_size: 20,
      }),
    enabled: tab === "all",
  });

  const overdueColumns: Column<OverduePayment>[] = [
    {
      key: "contract",
      header: "Contract / Inst",
      render: (r) => (
        <Link to={`/contracts/${r.contract_id}`} className="font-mono text-xs text-indigo-600 hover:underline">
          #{r.contract_id} · Inst #{r.installment_no}
        </Link>
      ),
    },
    {
      key: "type",
      header: "Type",
      render: (r) => <StatusBadge status={r.contract_type} />,
    },
    {
      key: "client",
      header: "Client & Phone",
      render: (r) => (
        <div>
          <Link to={`/clients/${r.client_id}`} className="font-medium text-slate-900 hover:text-indigo-600">
            {r.client_name}
          </Link>
          <div className="text-xs text-slate-500">{r.client_phone}</div>
        </div>
      ),
    },
    {
      key: "property",
      header: "Property & Agent",
      render: (r) => (
        <div>
          <div className="text-slate-800">{r.street_address}</div>
          <div className="text-xs text-slate-400">Agent: {r.agent_name}</div>
        </div>
      ),
    },
    {
      key: "due",
      header: "Due Date / Delay",
      render: (r) => (
        <div>
          <div>{formatDate(r.due_date)}</div>
          <div className="text-xs font-semibold text-rose-600">{r.days_overdue} days overdue</div>
        </div>
      ),
    },
    {
      key: "amount",
      header: "Amount",
      align: "right",
      render: (r) => <span className="font-bold text-rose-700 tabular-nums">{formatAZN(r.amount)}</span>,
    },
    {
      key: "action",
      header: "Action",
      align: "right",
      render: (r) => (
        <button
          type="button"
          onClick={() =>
            setPayTarget({
              contract_id: r.contract_id,
              installment_no: r.installment_no,
              amount: r.amount,
              due_date: r.due_date,
              client_name: r.client_name,
            })
          }
          className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-700"
        >
          <CreditCard className="h-3.5 w-3.5" /> Record
        </button>
      ),
    },
  ];

  const allColumns: Column<Payment>[] = [
    {
      key: "contract",
      header: "Contract / Inst",
      render: (r) => (
        <Link to={`/contracts/${r.contract_id}`} className="font-mono text-xs text-indigo-600 hover:underline">
          #{r.contract_id} · #{r.installment_no}
        </Link>
      ),
    },
    {
      key: "client",
      header: "Client",
      render: (r) => (
        <div>
          <div className="font-medium text-slate-900">{r.client_name}</div>
          <div className="text-xs text-slate-400">{r.street_address}</div>
        </div>
      ),
    },
    {
      key: "due",
      header: "Due Date",
      render: (r) => <span>{formatDate(r.due_date)}</span>,
    },
    {
      key: "amount",
      header: "Amount",
      align: "right",
      render: (r) => <span className="font-semibold tabular-nums">{formatAZN(r.amount)}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      key: "paid",
      header: "Paid Info",
      render: (r) =>
        r.paid_date ? (
          <div className="text-xs">
            <div>{formatDate(r.paid_date)}</div>
            <div className="text-slate-400">{r.method}</div>
          </div>
        ) : (
          "—"
        ),
    },
    {
      key: "action",
      header: "Action",
      align: "right",
      render: (r) =>
        r.status !== "PAID" ? (
          <button
            type="button"
            onClick={() => setPayTarget(r)}
            className="rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-700"
          >
            Record
          </button>
        ) : (
          <span className="text-xs text-slate-400">Paid</span>
        ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Payments & Overdue Collections</h1>
          <p className="text-sm text-slate-500">
            Track contract installments, overdue accounts, and record CASH/CARD/BANK_TRANSFER settlements (FR9).
          </p>
        </div>
        {tab === "overdue" && overdueQuery.data && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-right">
            <div className="text-xs font-medium text-rose-700">
              {overdueQuery.data.total_overdue_count.toLocaleString()} Overdue Installments
            </div>
            <div className="text-base font-bold text-rose-900 tabular-nums">
              {formatAZN(overdueQuery.data.total_overdue_amount)}
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            ["overdue", "Overdue Payments"],
            ["debtors", "Top Debtors"],
            ["all", "All Payments Ledger"],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => {
              setTab(k);
              setPage(1);
            }}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              tab === k ? "bg-indigo-600 text-white" : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "overdue" && (
        <>
          <div className="flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="relative min-w-[240px] flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search client, phone, address, or agent..."
                className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm"
              />
            </div>
            <select
              value={contractType}
              onChange={(e) => {
                setContractType(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="">All Contract Types</option>
              <option value="SALE">SALE</option>
              <option value="LEASE">LEASE</option>
            </select>
          </div>
          <DataTable
            columns={overdueColumns}
            data={overdueQuery.data?.items || []}
            rowKey={(r) => `${r.contract_id}-${r.installment_no}`}
            loading={overdueQuery.isLoading}
            page={overdueQuery.data?.page}
            pageSize={overdueQuery.data?.page_size}
            total={overdueQuery.data?.total}
            totalPages={overdueQuery.data?.total_pages}
            onPageChange={setPage}
          />
        </>
      )}

      {tab === "debtors" && (
        <DataTable<TopDebtor>
          columns={[
            {
              key: "client",
              header: "Client",
              render: (d) => (
                <Link to={`/clients/${d.client_id}`} className="font-medium text-indigo-600 hover:underline">
                  {d.client_name}
                </Link>
              ),
            },
            { key: "phone", header: "Phone", render: (d) => <span>{d.client_phone}</span> },
            {
              key: "count",
              header: "Overdue Count",
              align: "right",
              render: (d) => <span className="tabular-nums">{d.overdue_payments}</span>,
            },
            {
              key: "delay",
              header: "Longest Delay",
              align: "right",
              render: (d) => <span className="text-rose-600 tabular-nums">{d.longest_delay_days} days</span>,
            },
            {
              key: "total",
              header: "Total Overdue",
              align: "right",
              render: (d) => <span className="font-bold text-rose-700 tabular-nums">{formatAZN(d.total_overdue)}</span>,
            },
          ]}
          data={debtorsQuery.data || []}
          rowKey={(d) => d.client_id}
          loading={debtorsQuery.isLoading}
        />
      )}

      {tab === "all" && (
        <>
          <div className="flex gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
            {(["", "OVERDUE", "UPCOMING", "PAID"] as const).map((st) => (
              <button
                key={st || "ALL"}
                type="button"
                onClick={() => {
                  setStatusFilter(st);
                  setPage(1);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  statusFilter === st ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {st || "ALL PAYMENTS"}
              </button>
            ))}
          </div>
          <DataTable
            columns={allColumns}
            data={allQuery.data?.items || []}
            rowKey={(r) => `${r.contract_id}-${r.installment_no}`}
            loading={allQuery.isLoading}
            page={allQuery.data?.page}
            pageSize={allQuery.data?.page_size}
            total={allQuery.data?.total}
            totalPages={allQuery.data?.total_pages}
            onPageChange={setPage}
          />
        </>
      )}

      <RecordPaymentModal open={Boolean(payTarget)} onClose={() => setPayTarget(null)} target={payTarget} />
    </div>
  );
}
