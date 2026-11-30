import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Calculator, Plus, Power, PowerOff } from "lucide-react";
import { agentsApi } from "../api/agents";
import { referenceApi } from "../api/reference";
import { AgentHierarchyTree } from "../components/domain/AgentHierarchyTree";
import { Column, DataTable } from "../components/ui/DataTable";
import { Modal } from "../components/ui/Modal";
import { StatusBadge } from "../components/ui/StatusBadge";
import { useToast } from "../context/ToastContext";
import { Agent, AgentPerformance } from "../types/agent";
import { Office } from "../types/reference";
import { formatAZN, formatDate, formatPercent } from "../utils/format";

export function AgentsOfficesPage() {
  const qc = useQueryClient();
  const { pushSuccess, pushError } = useToast();

  const [tab, setTab] = useState<"directory" | "hierarchy" | "performance" | "offices">("directory");
  const [officeFilter, setOfficeFilter] = useState<number | "">("");
  const [activeFilter, setActiveFilter] = useState<string>("");
  const [page, setPage] = useState(1);

  // Agent Create Modal
  const [agentModalOpen, setAgentModalOpen] = useState(false);
  const [aOfficeId, setAOfficeId] = useState<number | "">("");
  const [aManagerId, setAManagerId] = useState<number | "">("");
  const [aFirst, setAFirst] = useState("");
  const [aLast, setALast] = useState("");
  const [aEmail, setAEmail] = useState("");
  const [aPhone, setAPhone] = useState("");
  const [aLicense, setALicense] = useState("");
  const [aComm, setAComm] = useState("0.030");

  // Commission Calculator Modal
  const [commAgent, setCommAgent] = useState<Agent | null>(null);
  const [commStart, setCommStart] = useState("2025-01-01");
  const [commEnd, setCommEnd] = useState("2025-12-31");

  // Office Create Modal
  const [officeModalOpen, setOfficeModalOpen] = useState(false);
  const [oName, setOName] = useState("");
  const [oAddr, setOAddr] = useState("");
  const [oDistrictId, setODistrictId] = useState<number | "">("");
  const [oPhone, setOPhone] = useState("");

  const officesQuery = useQuery({ queryKey: ["offices"], queryFn: () => referenceApi.listOffices() });
  const districtsQuery = useQuery({ queryKey: ["districts", "all"], queryFn: () => referenceApi.listDistricts() });

  const agentsQuery = useQuery({
    queryKey: ["agents", { officeFilter, activeFilter, page }],
    queryFn: () =>
      agentsApi.list({
        office_id: officeFilter ? Number(officeFilter) : undefined,
        is_active: activeFilter === "" ? undefined : activeFilter === "true",
        page,
        page_size: 20,
      }),
    enabled: tab === "directory",
  });

  const allAgentsForManager = useQuery({
    queryKey: ["agents", "managers-list"],
    queryFn: () => agentsApi.list({ is_active: true, page: 1, page_size: 100 }),
    enabled: agentModalOpen,
  });

  const hierarchyQuery = useQuery({
    queryKey: ["agents", "hierarchy", officeFilter || "all"],
    queryFn: () => agentsApi.hierarchy(officeFilter ? Number(officeFilter) : undefined),
    enabled: tab === "hierarchy",
  });

  const perfQuery = useQuery({
    queryKey: ["agents", "performance", officeFilter || "all"],
    queryFn: () =>
      agentsApi.performance({
        office_id: officeFilter ? Number(officeFilter) : undefined,
      }),
    enabled: tab === "performance",
  });

  const commQuery = useQuery({
    queryKey: ["agents", "commission", commAgent?.agent_id, commStart, commEnd],
    queryFn: () => agentsApi.commission(commAgent!.agent_id, commStart, commEnd),
    enabled: Boolean(commAgent && commStart && commEnd),
  });

  const toggleActiveMutation = useMutation({
    mutationFn: ({ id, active }: { id: number; active: boolean }) =>
      active ? agentsApi.deactivate(id) : agentsApi.reactivate(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["agents"] });
      pushSuccess("Agent status updated");
    },
    onError: (err) => pushError("Failed to update agent", err),
  });

  const createAgentMutation = useMutation({
    mutationFn: () =>
      agentsApi.create({
        office_id: Number(aOfficeId),
        manager_id: aManagerId ? Number(aManagerId) : null,
        first_name: aFirst,
        last_name: aLast,
        email: aEmail,
        phone: aPhone,
        license_no: aLicense,
        commission_rate: Number(aComm),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["agents"] });
      pushSuccess("Agent registered");
      setAgentModalOpen(false);
    },
    onError: (err) => pushError("Failed to register agent", err),
  });

  const createOfficeMutation = useMutation({
    mutationFn: () =>
      referenceApi.createOffice({
        name: oName,
        street_address: oAddr,
        district_id: Number(oDistrictId),
        phone: oPhone,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["offices"] });
      pushSuccess("Office created");
      setOfficeModalOpen(false);
      setOName("");
      setOAddr("");
      setOPhone("");
    },
    onError: (err) => pushError("Failed to create office", err),
  });

  const agentCols: Column<Agent>[] = [
    { key: "id", header: "ID", render: (a) => <span className="font-mono text-xs text-slate-500">#{a.agent_id}</span> },
    {
      key: "name",
      header: "Agent",
      render: (a) => (
        <div>
          <div className="font-medium text-slate-900">
            {a.first_name} {a.last_name}
          </div>
          <div className="text-xs text-slate-400">Lic: {a.license_no}</div>
        </div>
      ),
    },
    {
      key: "office",
      header: "Office & Manager",
      render: (a) => (
        <div>
          <div className="text-slate-800">{a.office_name}</div>
          <div className="text-xs text-slate-400">{a.manager_name ? `Mgr: ${a.manager_name}` : "Top Manager"}</div>
        </div>
      ),
    },
    {
      key: "contact",
      header: "Contact",
      render: (a) => (
        <div className="text-xs">
          <div>{a.phone}</div>
          <div className="text-slate-400">{a.email}</div>
        </div>
      ),
    },
    {
      key: "comm",
      header: "Rate / Hired",
      align: "right",
      render: (a) => (
        <div>
          <div className="font-semibold tabular-nums">{formatPercent(a.commission_rate)}</div>
          <div className="text-xs text-slate-400">{formatDate(a.hire_date)}</div>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (a) => (
        <StatusBadge
          status={a.is_active ? "ACTIVE_AGENT" : "INACTIVE_AGENT"}
          label={a.is_active ? "Active" : "Inactive"}
        />
      ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (a) => (
        <div className="inline-flex gap-1.5">
          <button
            type="button"
            onClick={() => setCommAgent(a)}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
            title="Commission calculator"
          >
            <Calculator className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => toggleActiveMutation.mutate({ id: a.agent_id, active: a.is_active })}
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium ${
              a.is_active
                ? "border-rose-200 text-rose-700 hover:bg-rose-50"
                : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
            }`}
          >
            {a.is_active ? <PowerOff className="h-3.5 w-3.5" /> : <Power className="h-3.5 w-3.5" />}
            {a.is_active ? "Deactivate" : "Reactivate"}
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Agents, Hierarchy & Offices</h1>
          <p className="text-sm text-slate-500">
            Agency offices, commission rates (0–10%), recursive supervision hierarchy (Q10), and agent performance (FR1, BR5).
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setOfficeModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Plus className="h-4 w-4" /> New Office
          </button>
          <button
            type="button"
            onClick={() => setAgentModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" /> Register Agent
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["directory", "Agents Directory"],
              ["hierarchy", "Supervision Hierarchy (CTE)"],
              ["performance", "Performance Leaderboard"],
              ["offices", "Offices"],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={`rounded-lg px-3.5 py-2 text-sm font-medium ${
                tab === k ? "bg-indigo-600 text-white" : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab !== "offices" && (
          <div className="flex gap-2">
            <select
              value={officeFilter}
              onChange={(e) => {
                setOfficeFilter(e.target.value ? Number(e.target.value) : "");
                setPage(1);
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
            >
              <option value="">All Offices</option>
              {officesQuery.data?.map((o) => (
                <option key={o.office_id} value={o.office_id}>
                  {o.name}
                </option>
              ))}
            </select>
            {tab === "directory" && (
              <select
                value={activeFilter}
                onChange={(e) => {
                  setActiveFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
              >
                <option value="">All Statuses</option>
                <option value="true">Active Only</option>
                <option value="false">Inactive Only</option>
              </select>
            )}
          </div>
        )}
      </div>

      {tab === "directory" && (
        <DataTable
          columns={agentCols}
          data={agentsQuery.data?.items || []}
          rowKey={(a) => a.agent_id}
          loading={agentsQuery.isLoading}
          page={agentsQuery.data?.page}
          pageSize={agentsQuery.data?.page_size}
          total={agentsQuery.data?.total}
          totalPages={agentsQuery.data?.total_pages}
          onPageChange={setPage}
        />
      )}

      {tab === "hierarchy" && <AgentHierarchyTree roots={hierarchyQuery.data || []} />}

      {tab === "performance" && (
        <DataTable<AgentPerformance>
          columns={[
            { key: "name", header: "Agent", render: (p) => <span className="font-medium text-slate-900">{p.agent_name}</span> },
            { key: "office", header: "Office", render: (p) => <span>{p.office_name}</span> },
            { key: "listings", header: "Total / Open", align: "right", render: (p) => `${p.total_listings} / ${p.active_listings}` },
            { key: "sales", header: "Sales", align: "right", render: (p) => p.sales_count },
            { key: "leases", header: "Leases", align: "right", render: (p) => p.leases_count },
            {
              key: "vol",
              header: "Sales Volume",
              align: "right",
              render: (p) => <span className="font-semibold tabular-nums">{formatAZN(p.total_sales_volume)}</span>,
            },
            {
              key: "comm",
              header: "Total Commission",
              align: "right",
              render: (p) => <span className="font-semibold text-emerald-700 tabular-nums">{formatAZN(p.total_commission)}</span>,
            },
            {
              key: "rating",
              header: "Avg Rating",
              align: "right",
              render: (p) => (p.avg_viewing_rating ? `${p.avg_viewing_rating} ★` : "—"),
            },
          ]}
          data={perfQuery.data || []}
          rowKey={(p) => p.agent_id}
          loading={perfQuery.isLoading}
        />
      )}

      {tab === "offices" && (
        <DataTable<Office>
          columns={[
            { key: "id", header: "ID", render: (o) => <span className="font-mono text-xs">#{o.office_id}</span> },
            { key: "name", header: "Office Name", render: (o) => <span className="font-semibold text-slate-900">{o.name}</span> },
            { key: "addr", header: "Address", render: (o) => o.street_address },
            { key: "loc", header: "District / City", render: (o) => `${o.district_name}, ${o.city_name}` },
            { key: "phone", header: "Phone", render: (o) => o.phone },
            { key: "agents", header: "Active Agents", align: "right", render: (o) => o.active_agent_count },
          ]}
          data={officesQuery.data || []}
          rowKey={(o) => o.office_id}
          loading={officesQuery.isLoading}
        />
      )}

      {/* Register Agent Modal */}
      <Modal open={agentModalOpen} onClose={() => setAgentModalOpen(false)} title="Register Agent" maxWidth="lg">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createAgentMutation.mutate();
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">First Name</label>
              <input type="text" required value={aFirst} onChange={(e) => setAFirst(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Last Name</label>
              <input type="text" required value={aLast} onChange={(e) => setALast(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Email</label>
              <input type="email" required value={aEmail} onChange={(e) => setAEmail(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Phone</label>
              <input type="text" required value={aPhone} onChange={(e) => setAPhone(e.target.value)} placeholder="+994 50 123 4567" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">License No</label>
              <input type="text" required value={aLicense} onChange={(e) => setALicense(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Commission Rate (0.000–0.100)</label>
              <input type="number" required step="0.005" min="0" max="0.1" value={aComm} onChange={(e) => setAComm(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Office</label>
              <select required value={aOfficeId} onChange={(e) => setAOfficeId(e.target.value ? Number(e.target.value) : "")} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                <option value="">Select Office</option>
                {officesQuery.data?.map((o) => <option key={o.office_id} value={o.office_id}>{o.name}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Manager (Optional)</label>
              <select value={aManagerId} onChange={(e) => setAManagerId(e.target.value ? Number(e.target.value) : "")} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                <option value="">No Manager (Top Level)</option>
                {allAgentsForManager.data?.items.map((ag) => (
                  <option key={ag.agent_id} value={ag.agent_id}>
                    {ag.first_name} {ag.last_name} ({ag.office_name})
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAgentModalOpen(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm">Cancel</button>
            <button type="submit" disabled={createAgentMutation.isPending} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white">Register</button>
          </div>
        </form>
      </Modal>

      {/* Commission Modal */}
      <Modal
        open={Boolean(commAgent)}
        onClose={() => setCommAgent(null)}
        title={`Agent Commission Calculator · ${commAgent?.first_name ?? ""} ${commAgent?.last_name ?? ""}`}
        maxWidth="md"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Start Date</label>
              <input type="date" value={commStart} onChange={(e) => setCommStart(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">End Date</label>
              <input type="date" value={commEnd} onChange={(e) => setCommEnd(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-center">
            <div className="text-xs font-medium text-emerald-700">Earned Sales Commission in Period</div>
            <div className="mt-1 text-2xl font-bold text-emerald-900 tabular-nums">
              {commQuery.isLoading ? "Calculating..." : formatAZN(commQuery.data?.commission_total)}
            </div>
          </div>
        </div>
      </Modal>

      {/* New Office Modal */}
      <Modal open={officeModalOpen} onClose={() => setOfficeModalOpen(false)} title="Create Office" maxWidth="md">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createOfficeMutation.mutate();
          }}
          className="space-y-4"
        >
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Office Name</label>
            <input type="text" required value={oName} onChange={(e) => setOName(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">District</label>
            <select required value={oDistrictId} onChange={(e) => setODistrictId(e.target.value ? Number(e.target.value) : "")} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
              <option value="">Select District</option>
              {districtsQuery.data?.map((d) => <option key={d.district_id} value={d.district_id}>{d.name} ({d.city_name})</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Street Address</label>
            <input type="text" required value={oAddr} onChange={(e) => setOAddr(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Phone</label>
            <input type="text" required value={oPhone} onChange={(e) => setOPhone(e.target.value)} placeholder="+994 12 404 9000" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOfficeModalOpen(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm">Cancel</button>
            <button type="submit" disabled={createOfficeMutation.isPending} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white">Create Office</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
