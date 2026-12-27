import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Users,
  FileSearch,
  PackageSearch,
  Sparkles,
  Trophy,
  FileCheck2,
  TrendingUp,
  Gauge,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/EmptyState";
import { getAdminStats } from "@/services/adminService";
import { formatDate } from "@/lib/format";
import type { AdminStats } from "@/types";

const CHART_COLORS = [
  "hsl(221 83% 53%)",
  "hsl(243 75% 59%)",
  "hsl(160 84% 39%)",
  "hsl(38 92% 50%)",
  "hsl(215 16% 47%)",
  "hsl(199 89% 48%)",
];

function KpiCard({
  icon: Icon,
  value,
  label,
  sub,
  tone = "primary",
}: {
  icon: typeof Users;
  value: string | number;
  label: string;
  sub?: string;
  tone?: "primary" | "secondary" | "success" | "warning" | "info";
}) {
  const toneClass = {
    primary: "bg-[hsl(var(--primary))/0.10] text-[hsl(var(--primary))]",
    secondary: "bg-[hsl(var(--secondary))/0.10] text-[hsl(var(--secondary))]",
    success: "bg-[hsl(var(--success))/0.12] text-[hsl(var(--success))]",
    warning: "bg-[hsl(var(--warning))/0.12] text-[hsl(var(--warning))]",
    info: "bg-[hsl(var(--info))/0.12] text-[hsl(var(--info))]",
  }[tone];

  return (
    <Card className="hover:translate-y-0">
      <CardContent className="p-5 pt-5">
        <div className="flex items-center justify-between">
          <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${toneClass}`}>
            <Icon className="h-5 w-5" />
          </span>
        </div>
        <p className="mt-4 text-[26px] font-bold tabular-nums leading-none tracking-tight text-[hsl(var(--foreground))]">
          {value}
        </p>
        <p className="mt-1.5 text-[13px] text-[hsl(var(--muted-foreground))]">{label}</p>
        {sub && <p className="mt-0.5 text-[11.5px] text-[hsl(var(--muted-foreground))]">{sub}</p>}
      </CardContent>
    </Card>
  );
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getAdminStats()
      .then((data) => active && setStats(data))
      .catch((err) => active && setError(err instanceof Error ? err.message : "Failed to load statistics."))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-[128px] rounded-card" />
          ))}
        </div>
        <Skeleton className="h-[340px] rounded-card" />
      </div>
    );
  }

  if (error || !stats) {
    return (
      <EmptyState
        icon={Gauge}
        title="Statistics unavailable"
        description={error || "Could not load platform analytics."}
      />
    );
  }

  const { totals, recent } = stats;
  const daily = stats.dailyReports.map((d) => ({ ...d, label: formatDate(d.date).replace(/, \d{4}$/, "") }));

  return (
    <div className="space-y-7">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[24px] font-semibold tracking-display text-[hsl(var(--foreground))]">Admin overview</h1>
          <p className="mt-1 text-[14px] text-[hsl(var(--muted-foreground))]">
            Live platform analytics, read directly from MongoDB.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link to="/admin/claims">
            <FileCheck2 className="h-4 w-4" /> Review claims
            {totals.pendingClaims > 0 && (
              <span className="ml-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[hsl(var(--warning))] px-1 text-[11px] font-bold text-white">
                {totals.pendingClaims}
              </span>
            )}
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard icon={Users} value={totals.users} label="Total users" sub={`+${recent.newUsers7} in 7 days`} />
        <KpiCard icon={FileSearch} value={totals.lostItems} label="Lost reports" tone="warning" />
        <KpiCard icon={PackageSearch} value={totals.foundItems} label="Found reports" tone="success" />
        <KpiCard
          icon={Sparkles}
          value={totals.matches}
          label="AI matches"
          sub={`avg score ${stats.avgMatchScore}%`}
          tone="secondary"
        />
        <KpiCard icon={Trophy} value={totals.recovered} label="Items recovered" tone="success" />
        <KpiCard icon={TrendingUp} value={`${totals.recoveryRate}%`} label="Recovery rate" tone="info" />
        <KpiCard icon={FileCheck2} value={totals.pendingClaims} label="Pending claims" tone="warning" />
        <KpiCard
          icon={FileCheck2}
          value={totals.resolvedClaims}
          label="Resolved claims"
          sub={`+${recent.newReports7} reports / 7 days`}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        {/* Reports over time */}
        <Card className="hover:translate-y-0">
          <CardContent className="p-6 pt-6">
            <h2 className="text-[15px] font-semibold text-[hsl(var(--foreground))]">Reports over time</h2>
            <p className="mb-4 text-[12.5px] text-[hsl(var(--muted-foreground))]">Lost vs found submissions per day.</p>
            {daily.length === 0 ? (
              <div className="flex h-[260px] items-center justify-center text-[13px] text-[hsl(var(--muted-foreground))]">
                Not enough data yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={daily} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="lostFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(38 92% 50%)" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="hsl(38 92% 50%)" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="foundFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(160 84% 39%)" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="hsl(160 84% 39%)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 12,
                      border: "1px solid hsl(var(--border))",
                      background: "hsl(var(--popover))",
                      fontSize: 12,
                    }}
                  />
                  <Area type="monotone" dataKey="lost" stroke="hsl(38 92% 50%)" strokeWidth={2} fill="url(#lostFill)" name="Lost" />
                  <Area type="monotone" dataKey="found" stroke="hsl(160 84% 39%)" strokeWidth={2} fill="url(#foundFill)" name="Found" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Category distribution */}
        <Card className="hover:translate-y-0">
          <CardContent className="p-6 pt-6">
            <h2 className="text-[15px] font-semibold text-[hsl(var(--foreground))]">Category distribution</h2>
            <p className="mb-4 text-[12.5px] text-[hsl(var(--muted-foreground))]">All reports by category.</p>
            {stats.categoryDistribution.length === 0 ? (
              <div className="flex h-[260px] items-center justify-center text-[13px] text-[hsl(var(--muted-foreground))]">
                No reports yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={stats.categoryDistribution} layout="vertical" margin={{ top: 0, right: 12, left: 8, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                  <YAxis
                    type="category"
                    dataKey="category"
                    width={78}
                    tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 12,
                      border: "1px solid hsl(var(--border))",
                      background: "hsl(var(--popover))",
                      fontSize: 12,
                    }}
                    cursor={{ fill: "hsl(var(--muted) / 0.5)" }}
                  />
                  <Bar dataKey="count" radius={[0, 6, 6, 0]} name="Reports">
                    {stats.categoryDistribution.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Link to="/admin/users" className="group">
          <Card>
            <CardContent className="flex items-center justify-between p-5 pt-5">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[hsl(var(--primary))/0.10] text-[hsl(var(--primary))]">
                  <Users className="h-5 w-5" />
                </span>
                <span className="text-[14px] font-medium text-[hsl(var(--foreground))]">Manage users</span>
              </div>
              <ArrowRight className="h-4 w-4 text-[hsl(var(--muted-foreground))] transition-transform group-hover:translate-x-0.5" />
            </CardContent>
          </Card>
        </Link>
        <Link to="/admin/reports" className="group">
          <Card>
            <CardContent className="flex items-center justify-between p-5 pt-5">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[hsl(var(--info))/0.12] text-[hsl(var(--info))]">
                  <PackageSearch className="h-5 w-5" />
                </span>
                <span className="text-[14px] font-medium text-[hsl(var(--foreground))]">All reports</span>
              </div>
              <ArrowRight className="h-4 w-4 text-[hsl(var(--muted-foreground))] transition-transform group-hover:translate-x-0.5" />
            </CardContent>
          </Card>
        </Link>
        <Link to="/admin/claims" className="group">
          <Card>
            <CardContent className="flex items-center justify-between p-5 pt-5">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[hsl(var(--warning))/0.12] text-[hsl(var(--warning))]">
                  <FileCheck2 className="h-5 w-5" />
                </span>
                <span className="text-[14px] font-medium text-[hsl(var(--foreground))]">Claim review</span>
              </div>
              <ArrowRight className="h-4 w-4 text-[hsl(var(--muted-foreground))] transition-transform group-hover:translate-x-0.5" />
            </CardContent>
          </Card>
        </Link>
      </div>
    </div>
  );
}
