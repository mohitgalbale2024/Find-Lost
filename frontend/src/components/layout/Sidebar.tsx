import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Search,
  PackageSearch,
  PlusCircle,
  ClipboardList,
  Sparkles,
  FileCheck2,
  Bell,
  UserCog,
  Users,
  ShieldCheck,
  ScrollText,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

const MAIN_NAV = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/lost", label: "Browse Lost", icon: Search },
  { to: "/found", label: "Browse Found", icon: PackageSearch },
  { to: "/report/lost", label: "Report Lost", icon: PlusCircle },
  { to: "/report/found", label: "Report Found", icon: PlusCircle },
  { to: "/my-reports", label: "My Reports", icon: ClipboardList },
  { to: "/matches", label: "AI Matches", icon: Sparkles },
  { to: "/claims", label: "Claims", icon: FileCheck2 },
  { to: "/notifications", label: "Notifications", icon: Bell },
  { to: "/profile", label: "Profile", icon: UserCog },
];

const ADMIN_NAV = [
  { to: "/admin", label: "Admin Overview", icon: ShieldCheck, end: true },
  { to: "/admin/users", label: "Users", icon: Users },
  { to: "/admin/reports", label: "All Reports", icon: ScrollText },
  { to: "/admin/claims", label: "Claim Review", icon: FileCheck2 },
];

function NavSection({ title, items }: { title?: string; items: typeof MAIN_NAV }) {
  return (
    <div className="mb-6">
      {title && (
        <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-[hsl(var(--muted-foreground))]">
          {title}
        </p>
      )}
      <nav className="space-y-1">
        {items.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to + label}
            to={to}
            end={end}
            className={({ isActive }) => cn("sidebar-item", isActive && "sidebar-item-active")}
          >
            <Icon />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

export function Sidebar({ onClose }: { onClose?: () => void }) {
  const { isAdmin } = useAuth();

  return (
    <aside className="flex h-full flex-col border-r border-[hsl(var(--sidebar-border))] bg-[hsl(var(--sidebar))]">
      <div className="flex h-16 items-center justify-between border-b border-[hsl(var(--sidebar-border))] px-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[hsl(var(--primary))] text-white shadow-button">
            <PackageSearch className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[15px] font-bold tracking-tight text-[hsl(var(--foreground))]">Find Lost AI</p>
            <p className="text-[10px] font-medium uppercase tracking-wider text-[hsl(var(--muted-foreground))]">
              SmartCampus
            </p>
          </div>
        </div>
        {onClose && (
          <button onClick={onClose} className="rounded-lg p-1.5 text-[hsl(var(--muted-foreground))] lg:hidden">
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <div className="nice-scroll flex-1 overflow-y-auto px-3 py-5">
        <NavSection items={MAIN_NAV} />
        {isAdmin && <NavSection title="Administration" items={ADMIN_NAV} />}
      </div>
    </aside>
  );
}
