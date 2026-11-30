import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Search } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { clientsApi } from "../api/clients";
import { Column, DataTable } from "../components/ui/DataTable";
import { Modal } from "../components/ui/Modal";
import { useToast } from "../context/ToastContext";
import { Client } from "../types/client";
import { formatDate } from "../utils/format";

export function ClientsPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { pushSuccess, pushError } = useToast();

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);

  const [finCode, setFinCode] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  const clientsQuery = useQuery({
    queryKey: ["clients", { search, roleFilter, page }],
    queryFn: () =>
      clientsApi.list({
        search: search.trim() || undefined,
        role: roleFilter || undefined,
        page,
        page_size: 20,
      }),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      clientsApi.create({
        fin_code: finCode.trim().toUpperCase(),
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        email: email.trim() || null,
        phone: phone.trim(),
      }),
    onSuccess: (created) => {
      qc.invalidateQueries({ queryKey: ["clients"] });
      pushSuccess("Client registered", `${created.first_name} ${created.last_name} (${created.fin_code})`);
      setModalOpen(false);
      setFinCode("");
      setFirstName("");
      setLastName("");
      setEmail("");
      setPhone("");
      navigate(`/clients/${created.client_id}`);
    },
    onError: (err) => pushError("Could not register client", err),
  });

  const columns: Column<Client>[] = [
    {
      key: "id",
      header: "ID",
      render: (c) => <span className="font-mono text-xs text-slate-500">#{c.client_id}</span>,
    },
    {
      key: "fin",
      header: "FIN Code",
      render: (c) => (
        <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-800">
          {c.fin_code}
        </span>
      ),
    },
    {
      key: "name",
      header: "Full Name",
      render: (c) => (
        <span className="font-medium text-slate-900">
          {c.first_name} {c.last_name}
        </span>
      ),
    },
    {
      key: "contact",
      header: "Contact",
      render: (c) => (
        <div>
          <div className="text-slate-800">{c.phone}</div>
          <div className="text-xs text-slate-400">{c.email || "No email"}</div>
        </div>
      ),
    },
    {
      key: "activity",
      header: "Properties / Offers / Contracts",
      align: "center",
      render: (c) => (
        <span className="text-xs text-slate-600 tabular-nums">
          {c.owned_properties_count} props · {c.offers_count} offers · {c.contracts_count} contracts
        </span>
      ),
    },
    {
      key: "registered",
      header: "Registered",
      render: (c) => <span className="text-xs text-slate-500">{formatDate(c.registered_at)}</span>,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Clients Directory</h1>
          <p className="text-sm text-slate-500">
            Owners, buyers, and tenants identified by unique 7-character Azerbaijani FIN code (FR2).
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" /> Register Client
        </button>
      </div>

      <div className="flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="relative min-w-[260px] flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by FIN code, name, email, or phone..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All Client Roles</option>
          <option value="OWNER">Property Owners</option>
          <option value="BUYER">Buyers (Sale Contracts)</option>
          <option value="TENANT">Tenants (Lease Contracts)</option>
          <option value="OWNER_AND_TENANT">Owners & Tenants Simultaneously (Q7)</option>
        </select>
      </div>

      <DataTable
        columns={columns}
        data={clientsQuery.data?.items || []}
        rowKey={(c) => c.client_id}
        loading={clientsQuery.isLoading}
        page={clientsQuery.data?.page}
        pageSize={clientsQuery.data?.page_size}
        total={clientsQuery.data?.total}
        totalPages={clientsQuery.data?.total_pages}
        onPageChange={setPage}
        onRowClick={(c) => navigate(`/clients/${c.client_id}`)}
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Register Client" maxWidth="md">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
          className="space-y-4"
        >
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              FIN Code (7 uppercase alphanumeric) <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              maxLength={7}
              value={finCode}
              onChange={(e) => setFinCode(e.target.value.toUpperCase())}
              placeholder="e.g. 5AZ9K12"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm uppercase"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">First Name</label>
              <input
                type="text"
                required
                maxLength={50}
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Last Name</label>
              <input
                type="text"
                required
                maxLength={50}
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Phone</label>
            <input
              type="text"
              required
              maxLength={20}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+994 50 123 4567"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Email (Optional)</label>
            <input
              type="email"
              maxLength={100}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {createMutation.isPending ? "Registering..." : "Register Client"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
