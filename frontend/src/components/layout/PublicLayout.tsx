import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { Menu, PackageSearch, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/lost", label: "Browse Lost" },
  { to: "/found", label: "Browse Found" },
  { to: "/how-it-works", label: "How it works" },
];

export function PublicLayout() {
  const { isAuthenticated } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  useEffect(() => setOpen(false), [location.pathname]);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="nav-glass sticky top-0 z-40">
        <div className="container flex h-16 items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-[9px] bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))]">
              <PackageSearch className="h-[18px] w-[18px]" />
            </div>
            <span className="font-display text-[15px] font-semibold tracking-tight text-[hsl(var(--foreground))]">
              Find Lost AI
            </span>
          </Link>

          <nav className="hidden items-center gap-0.5 md:flex">
            {NAV.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  cn(
                    "rounded-md px-3 py-2 text-[13.5px] font-medium transition-colors",
                    isActive
                      ? "text-[hsl(var(--foreground))]"
                      : "text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]"
                  )
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-2 md:flex">
            {isAuthenticated ? (
              <Button asChild size="sm">
                <Link to="/dashboard">Go to Dashboard</Link>
              </Button>
            ) : (
              <>
                <Button asChild variant="ghost" size="sm">
                  <Link to="/login">Sign in</Link>
                </Button>
                <Button asChild size="sm">
                  <Link to="/register">Get started</Link>
                </Button>
              </>
            )}
          </div>

          <button
            className="rounded-lg p-2 text-[hsl(var(--muted-foreground))] md:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {open && (
          <div className="border-t border-border bg-background px-4 py-3 md:hidden">
            <nav className="flex flex-col gap-1">
              {NAV.map(({ to, label }) => (
                <NavLink key={to} to={to} className="rounded-lg px-3 py-2.5 text-[14px] font-medium hover:bg-[hsl(var(--muted))]">
                  {label}
                </NavLink>
              ))}
            </nav>
            <div className="mt-3 flex gap-2">
              {isAuthenticated ? (
                <Button asChild className="flex-1">
                  <Link to="/dashboard">Dashboard</Link>
                </Button>
              ) : (
                <>
                  <Button asChild variant="outline" className="flex-1">
                    <Link to="/login">Sign in</Link>
                  </Button>
                  <Button asChild className="flex-1">
                    <Link to="/register">Get started</Link>
                  </Button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-border bg-[hsl(var(--muted))/0.4]">
        <div className="container flex flex-col items-center justify-between gap-3 py-8 sm:flex-row">
          <div className="flex items-center gap-2.5">
            <div className="flex h-6 w-6 items-center justify-center rounded-[7px] bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))]">
              <PackageSearch className="h-3.5 w-3.5" />
            </div>
            <span className="text-[13px] font-semibold text-[hsl(var(--foreground))]">Find Lost AI</span>
          </div>
          <p className="text-[12px] text-[hsl(var(--muted-foreground))]">
            AI-powered item recovery · MERN + FastAPI · © {new Date().getFullYear()}
          </p>
        </div>
      </footer>
    </div>
  );
}
