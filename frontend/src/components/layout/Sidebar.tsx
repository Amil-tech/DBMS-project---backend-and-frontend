import React from "react";
import { NavLink } from "react-router-dom";
import {
  BarChart3,
  Building2,
  CalendarClock,
  CreditCard,
  FileText,
  HandCoins,
  Home,
  LayoutDashboard,
  MapPin,
  Tag,
  Users,
  Briefcase,
} from "lucide-react";
import { useRole } from "../../context/RoleContext";
import { AgencyRole } from "../../types/common";

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  highlightRoles?: AgencyRole[];
}

const NAV_GROUPS: Array<{ title: string; items: NavItem[] }> = [
  {
    title: "Overview",
    items: [
      { to: "/", label: "Dashboard", icon: <LayoutDashboard className="h-4 w-4" /> },
    ],
  },
  {
    title: "Operations",
    items: [
      {
        to: "/listings",
        label: "Listings",
        icon: <Tag className="h-4 w-4" />,
        highlightRoles: ["AGENT"],
      },
      {
        to: "/properties",
        label: "Properties",
        icon: <Home className="h-4 w-4" />,
        highlightRoles: ["AGENT"],
      },
      {
        to: "/clients",
        label: "Clients",
        icon: <Users className="h-4 w-4" />,
        highlightRoles: ["AGENT"],
      },
      {
        to: "/viewings",
        label: "Viewings",
        icon: <CalendarClock className="h-4 w-4" />,
        highlightRoles: ["AGENT"],
      },
      {
        to: "/offers",
        label: "Offers",
        icon: <HandCoins className="h-4 w-4" />,
        highlightRoles: ["AGENT"],
      },
    ],
  },
  {
    title: "Contracts & Finance",
    items: [
      { to: "/contracts", label: "Contracts", icon: <FileText className="h-4 w-4" /> },
      {
        to: "/payments",
        label: "Payments & Overdue",
        icon: <CreditCard className="h-4 w-4" />,
        highlightRoles: ["MANAGER", "AGENT"],
      },
    ],
  },
  {
    title: "Organization & Reports",
    items: [
      {
        to: "/agents",
        label: "Agents & Offices",
        icon: <Briefcase className="h-4 w-4" />,
        highlightRoles: ["MANAGER", "ADMIN"],
      },
      {
        to: "/analytics",
        label: "Market Analytics",
        icon: <BarChart3 className="h-4 w-4" />,
        highlightRoles: ["MANAGER"],
      },
      {
        to: "/reference",
        label: "Reference Data",
        icon: <MapPin className="h-4 w-4" />,
        highlightRoles: ["ADMIN"],
      },
    ],
  },
];

export function Sidebar() {
  const { role } = useRole();

  return (
    <aside className="flex w-64 shrink-0 flex-col border-r border-slate-200 bg-slate-900 text-slate-200">
      <div className="flex items-center gap-3 border-b border-slate-800 px-5 py-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow">
          <Building2 className="h-5 w-5" />
        </div>
        <div>
          <div className="text-sm font-bold tracking-tight text-white">BakuRealty DBMS</div>
          <div className="text-[11px] text-slate-400">PostgreSQL · realestate</div>
        </div>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.title}>
            <div className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {group.title}
            </div>
            <div className="space-y-1">
              {group.items.map((item) => {
                const isRoleFocus = item.highlightRoles?.includes(role);
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === "/"}
                    className={({ isActive }) =>
                      `flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                        isActive
                          ? "bg-indigo-600 text-white shadow-sm"
                          : "text-slate-300 hover:bg-slate-800 hover:text-white"
                      }`
                    }
                  >
                    <span className="flex items-center gap-2.5">
                      {item.icon}
                      {item.label}
                    </span>
                    {isRoleFocus && (
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" title="Role focus" />
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
    </aside>
  );
}
