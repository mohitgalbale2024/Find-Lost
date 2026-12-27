import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FileCheck2, Inbox, MessageSquare, ShieldQuestion } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/EmptyState";
import { ClaimStatusBadge } from "@/components/common/StatusBadge";
import { Pagination } from "@/components/common/Pagination";
import { myClaims, claimsOnMyItems } from "@/services/claimService";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Claim, Pagination as PaginationType } from "@/types";

function ClaimCard({ claim, showClaimant }: { claim: Claim; showClaimant: boolean }) {
  return (
    <Card className="hover:translate-y-0">
      <CardContent className="p-5 pt-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="mb-1.5 flex flex-wrap items-center gap-2">
              <ClaimStatusBadge status={claim.status} />
              {showClaimant && claim.claimant && (
                <span className="text-[12px] text-[hsl(var(--muted-foreground))]">by {claim.claimant.name}</span>
              )}
            </div>
            <Link
              to={`/items/${claim.item?._id}`}
              className="text-[15px] font-semibold text-[hsl(var(--foreground))] hover:text-[hsl(var(--primary))]"
            >
              {claim.item?.title ?? "Item"}
            </Link>
            <p className="mt-0.5 text-[12px] text-[hsl(var(--muted-foreground))]">
              {claim.item?.category} · {claim.item?.location}
            </p>
          </div>
          <span className="shrink-0 text-[12px] text-[hsl(var(--muted-foreground))]">
            {formatDateTime(claim.createdAt)}
          </span>
        </div>

        <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-[hsl(var(--muted))/0.5] px-3.5 py-3">
          <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(var(--muted-foreground))]" />
          <p className="text-[13px] leading-relaxed text-[hsl(var(--foreground))]">{claim.message}</p>
        </div>

        {claim.proofDetails && (
          <div className="mt-2 flex items-start gap-2.5 rounded-xl bg-[hsl(var(--muted))/0.5] px-3.5 py-3">
            <ShieldQuestion className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(var(--muted-foreground))]" />
            <p className="text-[13px] leading-relaxed text-[hsl(var(--muted-foreground))]">
              <span className="font-medium text-[hsl(var(--foreground))]">Proof:</span> {claim.proofDetails}
            </p>
          </div>
        )}

        {claim.reviewNote && (
          <p className="mt-3 text-[12px] text-[hsl(var(--muted-foreground))]">
            <span className="font-medium">Reviewer note:</span> {claim.reviewNote}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export default function Claims() {
  const [tab, setTab] = useState<"mine" | "incoming">("mine");
  const [claims, setClaims] = useState<Claim[]>([]);
  const [pagination, setPagination] = useState<PaginationType | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = tab === "mine" ? await myClaims({ page, limit: 8 }) : await claimsOnMyItems({ page, limit: 8 });
      setClaims(data.items);
      setPagination(data.pagination);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load claims.");
      setClaims([]);
    } finally {
      setLoading(false);
    }
  }, [tab, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const TABS = [
    { value: "mine" as const, label: "My claims", icon: FileCheck2 },
    { value: "incoming" as const, label: "Claims on my items", icon: Inbox },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-display text-[hsl(var(--foreground))]">Claims</h1>
        <p className="mt-1 text-[14px] text-[hsl(var(--muted-foreground))]">
          Ownership claims you've filed and claims others have filed on your found items.
        </p>
      </div>

      <div className="inline-flex rounded-[10px] border border-border bg-card p-1">
        {TABS.map(({ value, label, icon: Icon }) => (
          <button
            key={value}
            onClick={() => {
              setTab(value);
              setPage(1);
            }}
            className={cn(
              "inline-flex items-center gap-2 rounded-[7px] px-4 py-1.5 text-[13px] font-medium transition-colors",
              tab === value
                ? "bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))]"
                : "text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]"
            )}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-[160px] rounded-card" />
          ))}
        </div>
      ) : error ? (
        <EmptyState icon={FileCheck2} title="Couldn't load claims" description={error} action={<Button onClick={() => void load()}>Try again</Button>} />
      ) : claims.length === 0 ? (
        <EmptyState
          icon={tab === "mine" ? FileCheck2 : Inbox}
          title={tab === "mine" ? "You haven't filed any claims" : "No incoming claims yet"}
          description={
            tab === "mine"
              ? "Found something that belongs to you? Open the item and file a claim to prove ownership."
              : "When someone claims one of your found items, it'll show up here for you to see."
          }
        />
      ) : (
        <>
          <div className="space-y-3">
            {claims.map((c) => (
              <ClaimCard key={c._id} claim={c} showClaimant={tab === "incoming"} />
            ))}
          </div>
          {pagination && <Pagination pagination={pagination} onPageChange={setPage} />}
        </>
      )}
    </div>
  );
}
