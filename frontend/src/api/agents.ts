import { api } from "./client";
import {
  Agent,
  AgentCommission,
  AgentDetail,
  AgentHierarchyNode,
  AgentPerformance,
} from "../types/agent";
import { PaginatedResponse } from "../types/common";

export const agentsApi = {
  list: (params?: {
    office_id?: number;
    is_active?: boolean;
    manager_id?: number;
    search?: string;
    page?: number;
    page_size?: number;
  }) => api.get<PaginatedResponse<Agent>>("/agents", params),
  get: (agentId: number) => api.get<AgentDetail>(`/agents/${agentId}`),
  hierarchy: (officeId?: number) => api.get<AgentHierarchyNode[]>("/agents/hierarchy", { office_id: officeId }),
  performance: (params?: { office_id?: number; is_active?: boolean; sort_by?: string }) =>
    api.get<AgentPerformance[]>("/agents/performance", params),
  commission: (agentId: number, startDate: string, endDate: string) =>
    api.get<AgentCommission>(`/agents/${agentId}/commission`, {
      start_date: startDate,
      end_date: endDate,
    }),
  create: (payload: {
    office_id: number;
    manager_id?: number | null;
    first_name: string;
    last_name: string;
    email: string;
    phone: string;
    license_no: string;
    hire_date?: string;
    commission_rate: number;
  }) => api.post<Agent>("/agents", payload),
  update: (agentId: number, payload: Record<string, unknown>) => api.patch<Agent>(`/agents/${agentId}`, payload),
  deactivate: (agentId: number) => api.post<Agent>(`/agents/${agentId}/deactivate`),
  reactivate: (agentId: number) => api.post<Agent>(`/agents/${agentId}/reactivate`),
};
