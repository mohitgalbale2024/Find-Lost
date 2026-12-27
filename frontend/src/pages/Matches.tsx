import { useCallback, useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EmptyState } from "@/components/common/EmptyState";
import { MatchCard } from "@/components/common/MatchCard";
import { Pagination } from "@/components/common/Pagination";
import { myMatches } from "@/services/matchService";
import type { Match, Pagination as PaginationType } from "@/types";

const ALL = "__all__";
const STATUS_OPTIONS = ["pending", "accepted", "rejected", "confirmed"];
const SCORE_OPTIONS = [
  { value: ALL, label: "Any score" },
  { value: "75", label: "75% and above" },
  { value: "50", label: "50% and above" },
  { value: "25", label: "25% and above" },
];

export default function Matches() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [pagination, setPagination] = useState<PaginationType | null>(null);
  const [status, setStatus] = useState(ALL);
  const [minScore, setMinScore] = useState(ALL);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await myMatches({
        page,
        limit: 6,
        status: status !== ALL ? status : undefined,
        minScore: minScore !== ALL ? Number(minScore) : undefined,
      });
      setMatches(data.items);
      setPagination(data.pagination);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load matches.");
      setMatches([]);
    } finally {
      setLoading(false);
    }
  }, [page, status, minScore]);

  useEffect(() => {
    void load();
  }, [load]);

  const reset = (setter: (v: string) => void) => (value: string) => {
    setter(value);
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-display text-[hsl(var(--foreground))]">AI matches</h1>
        <p className="mt-1 text-[14px] text-[hsl(var(--muted-foreground))]">
          Candidate pairings between your reports and the catalogue, ranked by an explainable confidence score.
        </p>
      </div>

      <div className="flex flex-col gap-4 rounded-card border border-border bg-card p-5 shadow-card sm:flex-row sm:items-end">
        <div className="space-y-2 sm:w-56">
          <Label>Status</Label>
          <Select value={status} onValueChange={reset(setStatus)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Any status</SelectItem>
              {STATUS_OPTIONS.map((s) => (
                <SelectItem key={s} value={s} className="capitalize">
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2 sm:w-56">
          <Label>Minimum score</Label>
          <Select value={minScore} onValueChange={reset(setMinScore)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SCORE_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-[148px] rounded-card" />
          ))}
        </div>
      ) : error ? (
        <EmptyState icon={Sparkles} title="Couldn't load matches" description={error} action={<Button onClick={() => void load()}>Try again</Button>} />
      ) : matches.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No matches to show"
          description="Once the AI finds candidate pairings for your reports, they'll appear here with a score, a reason and side-by-side evidence."
        />
      ) : (
        <>
          <div className="space-y-4">
            {matches.map((m) => (
              <MatchCard key={m._id} match={m} to={`/matches/${m._id}`} />
            ))}
          </div>
          {pagination && <Pagination pagination={pagination} onPageChange={setPage} />}
        </>
      )}
    </div>
  );
}
