import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  FileSearch,
  PackageSearch,
  Sparkles,
  FileCheck2,
  PlusCircle,
  ArrowRight,
  ClipboardList,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/EmptyState";
import { ItemCard } from "@/components/common/ItemCard";
import { MatchCard } from "@/components/common/MatchCard";
import { useAuth } from "@/context/AuthContext";
import { myItems } from "@/services/itemService";
import { myMatches } from "@/services/matchService";
import { myClaims } from "@/services/claimService";
import type { Item, Match } from "@/types";

interface Overview {
  lost: number;
  found: number;
  matches: number;
  claims: number;
}

function StatCard({
  to,
  icon: Icon,
  value,
  label,
  tone = "primary",
}: {
  to: string;
  icon: typeof FileSearch;
  value: number;
  label: string;
  tone?: "primary" | "secondary" | "success" | "warning";
}) {
  const toneClass = {
    primary: "bg-[hsl(var(--primary))/0.10] text-[hsl(var(--primary))]",
    secondary: "bg-[hsl(var(--secondary))/0.10] text-[hsl(var(--secondary))]",
    success: "bg-[hsl(var(--success))/0.12] text-[hsl(var(--success))]",
    warning: "bg-[hsl(var(--warning))/0.12] text-[hsl(var(--warning))]",
  }[tone];

  return (
    <Link to={to}>
      <Card>
        <CardContent className="flex items-center gap-4 p-5 pt-5">
          <span className={`flex h-10 w-10 items-center justify-center rounded-[10px] ${toneClass}`}>
            <Icon className="h-5 w-5" />
          </span>
          <div>
            <p className="text-[22px] font-semibold tabular-nums leading-tight text-[hsl(var(--foreground))]">{value}</p>
            <p className="text-[12.5px] text-[hsl(var(--muted-foreground))]">{label}</p>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [overview, setOverview] = useState<Overview | null>(null);
  const [recentItems, setRecentItems] = useState<Item[]>([]);
  const [recentMatches, setRecentMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [lost, found, matches, claims, items, recentMatchList] = await Promise.all([
          myItems({ type: "lost", limit: 1 }),
          myItems({ type: "found", limit: 1 }),
          myMatches({ limit: 1 }),
          myClaims({ limit: 1 }),
          myItems({ limit: 4 }),
          myMatches({ limit: 2, minScore: 50 }),
        ]);
        if (!active) return;
        setOverview({
          lost: lost.pagination.total,
          found: found.pagination.total,
          matches: matches.pagination.total,
          claims: claims.pagination.total,
        });
        setRecentItems(items.items);
        setRecentMatches(recentMatchList.items);
      } catch {
        if (active) setOverview({ lost: 0, found: 0, matches: 0, claims: 0 });
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const firstName = user?.name?.split(" ")[0] ?? "there";

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[24px] font-semibold tracking-display text-[hsl(var(--foreground))]">
            Welcome back, {firstName}
          </h1>
          <p className="mt-1 text-[14px] text-[hsl(var(--muted-foreground))]">
            Here's what's happening with your reports and matches.
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild>
            <Link to="/report/lost">
              <PlusCircle className="h-4 w-4" /> Report lost
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/report/found">
              <PlusCircle className="h-4 w-4" /> Report found
            </Link>
          </Button>
        </div>
      </div>

      {/* Stats */}
      {loading ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-[84px] rounded-card" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard to="/my-reports" icon={FileSearch} value={overview?.lost ?? 0} label="My lost reports" />
          <StatCard to="/my-reports" icon={PackageSearch} value={overview?.found ?? 0} label="My found reports" tone="secondary" />
          <StatCard to="/matches" icon={Sparkles} value={overview?.matches ?? 0} label="AI matches" tone="success" />
          <StatCard to="/claims" icon={FileCheck2} value={overview?.claims ?? 0} label="My claims" tone="warning" />
        </div>
      )}

      {/* AI matches */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[hsl(var(--secondary))]" />
            <h2 className="text-[17px] font-semibold text-[hsl(var(--foreground))]">Recent AI matches</h2>
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link to="/matches">
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        {loading ? (
          <div className="space-y-4">
            <Skeleton className="h-[132px] rounded-card" />
            <Skeleton className="h-[132px] rounded-card" />
          </div>
        ) : recentMatches.length === 0 ? (
          <EmptyState
            icon={Sparkles}
            title="No strong matches yet"
            description="When your reports closely resemble a counterpart, matches with an AI confidence score will appear here."
            action={
              <Button asChild variant="outline">
                <Link to="/matches">Open matches</Link>
              </Button>
            }
          />
        ) : (
          <div className="space-y-4">
            {recentMatches.map((m) => (
              <MatchCard key={m._id} match={m} to={`/matches/${m._id}`} />
            ))}
          </div>
        )}
      </section>

      {/* Recent reports */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ClipboardList className="h-4 w-4 text-[hsl(var(--primary))]" />
            <h2 className="text-[17px] font-semibold text-[hsl(var(--foreground))]">My recent reports</h2>
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link to="/my-reports">
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-[260px] rounded-card" />
            ))}
          </div>
        ) : recentItems.length === 0 ? (
          <EmptyState
            icon={Search}
            title="You haven't reported anything yet"
            description="Report a lost or found item and the AI pipeline will start searching immediately."
            action={
              <Button asChild>
                <Link to="/report/lost">Report an item</Link>
              </Button>
            }
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {recentItems.map((item) => (
              <ItemCard key={item._id} item={item} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
