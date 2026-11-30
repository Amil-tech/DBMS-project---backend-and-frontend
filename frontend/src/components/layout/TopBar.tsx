import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Database, ShieldCheck, UserCheck } from "lucide-react";
import { agentsApi } from "../../api/agents";
import { healthApi } from "../../api/reference";
import { useRole } from "../../context/RoleContext";
import { AgencyRole } from "../../types/common";

const ROLES: Array<{ value: AgencyRole; label: string }> = [
  { value: "AGENT", label: "Agent" },
  { value: "MANAGER", label: "Office Manager" },
  { value: "ADMIN", label: "Administrator" },
];

export function TopBar() {
  const { role, setRole, activeAgentId, setActiveAgentId } = useRole();

  const healthQuery = useQuery({
    queryKey: ["health"],
    queryFn: healthApi.check,
    staleTime: 60_000,
    retry: 1,
  });

  const agentsQuery = useQuery({
    queryKey: ["agents", "active-selector"],
    queryFn: () => agentsApi.list({ is_active: true, page: 1, page_size: 100 }),
    staleTime: 5 * 60_000,
  });

  return (
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-white px-6 py-3">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5 rounded-lg bg-slate-100 p-1">
          <ShieldCheck className="ml-1.5 h-4 w-4 text-slate-500" />
          <span className="mr-1 text-xs font-medium text-slate-500">Perspective:</span>
          {ROLES.map((r) => (
            <button
              key={r.value}
              type="button"
              onClick={() => setRole(r.value)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                role === r.value
                  ? "bg-white text-indigo-700 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>

        {(role === "AGENT" || role === "MANAGER") && (
          <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1">
            <UserCheck className="h-3.5 w-3.5 text-slate-500" />
            <span className="text-xs font-medium text-slate-500">Active Agent:</span>
            <select
              value={activeAgentId ?? ""}
              onChange={(e) => setActiveAgentId(e.target.value ? Number(e.target.value) : null)}
              className="bg-transparent text-xs font-medium text-slate-800 focus:outline-none"
            >
              <option value="">All Agents</option>
              {agentsQuery.data?.items.map((a) => (
                <option key={a.agent_id} value={a.agent_id}>
                  {a.first_name} {a.last_name} ({a.office_name})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 text-xs">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-medium ${
            healthQuery.isSuccess
              ? "bg-emerald-50 text-emerald-700"
              : healthQuery.isError
                ? "bg-rose-50 text-rose-700"
                : "bg-slate-100 text-slate-600"
          }`}
        >
          <Database className="h-3.5 w-3.5" />
          {healthQuery.isSuccess
            ? `DB Connected · ${healthQuery.data.database} (${healthQuery.data.table_count} tables)`
            : healthQuery.isError
              ? "DB Disconnected"
              : "Checking DB..."}
        </span>
      </div>
    </header>
  );
}
