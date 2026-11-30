import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { KeyRound } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { contractsApi } from "../api/contracts";
import { CreateLeaseModal } from "../components/domain/CreateLeaseModal";
import { Column, DataTable } from "../components/ui/DataTable";
import { StatusBadge } from "../components/ui/StatusBadge";
import { useRole } from "../context/RoleContext";
import { Contract } from "../types/contract";
import { formatAZN, formatDate } from "../utils/format";

export function ContractsPage() {
  const navigate = useNavigate();
  const { activeAgentId } = useRole();

  const [contractType, setContractType] = useState("");
  const [onlyMine, setOnlyMine] = useState(false);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);
  const [leaseOpen, setLeaseOpen] = useState(false);

  const contractsQuery = useQuery({
    queryKey: ["contracts", { contractType, onlyMine, activeAgentId, fromDate, toDate, page }],
    queryFn: () =>
      contractsApi.list({
        contract_type: contractType || undefined,
        agent_id: onlyMine && activeAgentId ? activeAgentId : undefined,
        from_date: fromDate || undefined,
        to_date: toDate || undefined,
        page,
        page_size: 20,
      }),
  });

  const columns: Column<Contract>[] = [
    {
      key: "id",
      header: "Contract",
      render: (c) => <span className="font-mono text-xs text-indigo-600">#{c.contract_id}</span>,
    },
    {
      key: "type",
      header: "Type",
      render: (c) => <StatusBadge status={c.contract_type} />,
    },
    {
      key: "property",
      header: "Property",
      render: (c) => (
        <div>
          <div className="font-medium text-slate-900">{c.street_address}</div>
          <div className="text-xs text-slate-500">
            {c.district_name}, {c.city_name}
          </div>
        </div>
      ),
    },
    {
      key: "client",
      header: "Buyer / Tenant",
      render: (c) => (
        <div>
          <div className="font-medium text-slate-800">{c.client_name}</div>
          <div className="font-mono text-xs text-slate-400">{c.client_fin}</div>
        </div>
      ),
    },
    {
      key: "signed",
      header: "Signed Date",
      render: (c) => <span>{formatDate(c.signed_date)}</span>,
    },
    {
      key: "value",
      header: "Value / Monthly Rent",
      align: "right",
      render: (c) => (
        <div>
          <div className="font-semibold text-slate-900 tabular-nums">{formatAZN(c.contract_value)}</div>
          {c.commission_amount && (
            <div className="text-xs text-emerald-600 tabular-nums">Comm: {formatAZN(c.commission_amount)}</div>
          )}
          {c.start_date && c.end_date && (
            <div className="text-xs text-slate-400">
              {formatDate(c.start_date)} → {formatDate(c.end_date)}
            </div>
          )}
        </div>
      ),
    },
    {
      key: "payments",
      header: "Payments",
      align: "center",
      render: (c) => (
        <div className="text-xs">
          <span className="font-semibold text-slate-800 tabular-nums">
            {c.paid_installments} / {c.total_installments} paid
          </span>
          {c.overdue_installments > 0 && (
            <div className="font-semibold text-rose-600">{c.overdue_installments} overdue</div>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Contracts Registry</h1>
          <p className="text-sm text-slate-500">
            Sale contracts (created via accepting offers) and Lease contracts with installment schedules (FR7, FR8).
          </p>
        </div>
        <button
          type="button"
          onClick={() => setLeaseOpen(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
        >
          <KeyRound className="h-4 w-4" /> Sign New Lease
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <select
          value={contractType}
          onChange={(e) => {
            setContractType(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">Sale & Lease</option>
          <option value="SALE">SALE</option>
          <option value="LEASE">LEASE</option>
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
            My Contracts Only
          </label>
        )}
      </div>

      <DataTable
        columns={columns}
        data={contractsQuery.data?.items || []}
        rowKey={(c) => c.contract_id}
        loading={contractsQuery.isLoading}
        page={contractsQuery.data?.page}
        pageSize={contractsQuery.data?.page_size}
        total={contractsQuery.data?.total}
        totalPages={contractsQuery.data?.total_pages}
        onPageChange={setPage}
        onRowClick={(c) => navigate(`/contracts/${c.contract_id}`)}
      />

      <CreateLeaseModal open={leaseOpen} onClose={() => setLeaseOpen(false)} />
    </div>
  );
}
