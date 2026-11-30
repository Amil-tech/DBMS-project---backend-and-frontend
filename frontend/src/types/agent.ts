export interface Agent {
  agent_id: number;
  office_id: number;
  manager_id: number | null;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  license_no: string;
  hire_date: string;
  commission_rate: string;
  is_active: boolean;
  office_name?: string | null;
  manager_name?: string | null;
}

export interface AgentListingBrief {
  listing_id: number;
  property_id: number;
  street_address: string;
  listing_type: string;
  asking_price: string;
  status: string;
  listed_date: string;
}

export interface AgentDetail extends Agent {
  subordinates: Agent[];
  recent_listings: AgentListingBrief[];
}

export interface AgentHierarchyNode {
  agent_id: number;
  full_name: string;
  office_id: number;
  office_name: string;
  is_active: boolean;
  commission_rate: string;
  manager_id: number | null;
  level: number;
  path: string;
  children: AgentHierarchyNode[];
}

export interface AgentPerformance {
  agent_id: number;
  agent_name: string;
  office_name: string;
  is_active: boolean;
  total_listings: number;
  active_listings: number;
  sales_count: number;
  leases_count: number;
  total_sales_volume: string;
  total_commission: string;
  avg_viewing_rating: string | null;
}

export interface AgentCommission {
  agent_id: number;
  start_date: string;
  end_date: string;
  commission_total: string;
}
