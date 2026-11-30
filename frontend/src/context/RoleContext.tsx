import React, { createContext, useContext, useState } from "react";
import { AgencyRole } from "../types/common";

interface RoleContextValue {
  role: AgencyRole;
  setRole: (role: AgencyRole) => void;
  activeAgentId: number | null;
  setActiveAgentId: (id: number | null) => void;
}

const RoleContext = createContext<RoleContextValue | undefined>(undefined);

export function RoleProvider({ children }: { children: React.ReactNode }) {
  const [role, setRoleState] = useState<AgencyRole>(() => {
    const saved = localStorage.getItem("rems_role");
    if (saved === "AGENT" || saved === "MANAGER" || saved === "ADMIN") return saved;
    return "AGENT";
  });

  const [activeAgentId, setActiveAgentIdState] = useState<number | null>(() => {
    const saved = localStorage.getItem("rems_active_agent_id");
    if (!saved) return null;
    const parsed = Number(saved);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  });

  const setRole = (next: AgencyRole) => {
    setRoleState(next);
    localStorage.setItem("rems_role", next);
  };

  const setActiveAgentId = (id: number | null) => {
    setActiveAgentIdState(id);
    if (id === null) {
      localStorage.removeItem("rems_active_agent_id");
    } else {
      localStorage.setItem("rems_active_agent_id", String(id));
    }
  };

  return (
    <RoleContext.Provider value={{ role, setRole, activeAgentId, setActiveAgentId }}>
      {children}
    </RoleContext.Provider>
  );
}

export function useRole() {
  const ctx = useContext(RoleContext);
  if (!ctx) throw new Error("useRole must be used inside RoleProvider");
  return ctx;
}
