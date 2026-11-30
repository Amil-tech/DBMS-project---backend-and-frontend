import React, { useState } from "react";
import { ChevronDown, ChevronRight, User } from "lucide-react";
import { AgentHierarchyNode } from "../../types/agent";
import { formatPercent } from "../../utils/format";
import { StatusBadge } from "../ui/StatusBadge";

function HierarchyNodeItem({ node }: { node: AgentHierarchyNode }) {
  const [expanded, setExpanded] = useState(true);
  const hasChildren = node.children.length > 0;

  return (
    <div className="select-none">
      <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2.5 shadow-2xs hover:border-indigo-200">
        <div className="flex items-center gap-2">
          {hasChildren ? (
            <button
              type="button"
              onClick={() => setExpanded((e) => !e)}
              className="rounded p-0.5 text-slate-500 hover:bg-slate-100"
            >
              {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            </button>
          ) : (
            <span className="w-5" />
          )}
          <User className="h-4 w-4 text-indigo-600" />
          <div>
            <span className="text-sm font-semibold text-slate-900">{node.full_name}</span>
            <span className="ml-2 text-xs text-slate-500">
              Level {node.level} · {node.office_name}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500 tabular-nums">
            Comm: {formatPercent(node.commission_rate)}
          </span>
          <StatusBadge
            status={node.is_active ? "ACTIVE_AGENT" : "INACTIVE_AGENT"}
            label={node.is_active ? "Active" : "Inactive"}
          />
        </div>
      </div>

      {hasChildren && expanded && (
        <div className="ml-6 mt-2 space-y-2 border-l-2 border-indigo-100 pl-4">
          {node.children.map((ch) => (
            <HierarchyNodeItem key={ch.agent_id} node={ch} />
          ))}
        </div>
      )}
    </div>
  );
}

export function AgentHierarchyTree({ roots }: { roots: AgentHierarchyNode[] }) {
  if (roots.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        No supervision hierarchy records found.
      </div>
    );
  }
  return (
    <div className="space-y-3">
      {roots.map((root) => (
        <HierarchyNodeItem key={root.agent_id} node={root} />
      ))}
    </div>
  );
}
