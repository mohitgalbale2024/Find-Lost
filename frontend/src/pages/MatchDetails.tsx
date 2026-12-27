import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowLeftRight, Check, Sparkles, TriangleAlert, X, Handshake, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { PageLoader, Spinner } from "@/components/ui/spinner";
import { EmptyState } from "@/components/common/EmptyState";
import { ScoreRing } from "@/components/common/ScoreRing";
import { MatchStatusBadge, ItemStatusBadge } from "@/components/common/StatusBadge";
import { getMatch, updateMatchStatus, rematchItem } from "@/services/matchService";
import { formatDate } from "@/lib/format";
import { ApiError } from "@/lib/api";
import type { Item, Match, MatchStatus } from "@/types";

function SignalBar({ label, value }: { label: string; value: number }) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  const color = pct >= 75 ? "bg-[hsl(var(--success))]" : pct >= 50 ? "bg-[hsl(var(--warning))]" : "bg-[hsl(var(--muted-foreground))]";
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-[12px]">
        <span className="font-medium text-[hsl(var(--muted-foreground))]">{label}</span>
        <span className="font-semibold tabular-nums text-[hsl(var(--foreground))]">{pct}%</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-[hsl(var(--muted))]">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%`, transition: "width 0.6s cubic-bezier(0.22,1,0.36,1)" }} />
      </div>
    </div>
  );
}

function EvidenceCard({ item }: { item: Item }) {
  return (
    <Link
      to={`/items/${item._id}`}
      className="block overflow-hidden rounded-2xl border border-border bg-card transition-all hover:-translate-y-0.5 hover:shadow-card-hover"
    >
      <div className="aspect-[16/10] w-full overflow-hidden bg-[hsl(var(--muted))]">
        {item.images?.[0]?.url ? (
          <img src={item.images[0].url} alt={item.title} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[hsl(var(--muted-foreground))]">
            <ArrowLeftRight className="h-6 w-6 opacity-40" />
          </div>
        )}
      </div>
      <div className="p-4">
        <div className="mb-1.5 flex items-center gap-2">
          <Badge variant={item.type === "lost" ? "destructive" : "success"}>
            {item.type === "lost" ? "Lost" : "Found"}
          </Badge>
          <ItemStatusBadge status={item.status} />
        </div>
        <p className="truncate text-[14px] font-semibold text-[hsl(var(--foreground))]">{item.title}</p>
        <p className="truncate text-[12px] text-[hsl(var(--muted-foreground))]">
          {item.location} · {formatDate(item.date)}
        </p>
      </div>
    </Link>
  );
}

export default function MatchDetails() {
  const { id = "" } = useParams();
  const navigate = useNavigate();

  const [match, setMatch] = useState<Match | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState<MatchStatus | "rematch" | null>(null);
  const [actionError, setActionError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setMatch(await getMatch(id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Match not found.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const setStatus = async (status: MatchStatus) => {
    setActionError("");
    setActionLoading(status);
    try {
      setMatch(await updateMatchStatus(id, status));
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Could not update match.");
    } finally {
      setActionLoading(null);
    }
  };

  const rematch = async () => {
    if (!match) return;
    setActionError("");
    setActionLoading("rematch");
    try {
      await rematchItem(match.lostItem._id);
      await load();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Rematch failed.");
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) return <PageLoader label="Loading match" />;

  if (error || !match) {
    return (
      <div className="py-10">
        <EmptyState
          icon={TriangleAlert}
          title="Match not available"
          description={error || "This match could not be found."}
          action={
            <Button variant="outline" onClick={() => navigate("/matches")}>
              <ArrowLeft className="h-4 w-4" /> Back to matches
            </Button>
          }
        />
      </div>
    );
  }

  const b = match.breakdown;

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" className="-ml-2" onClick={() => navigate(-1)}>
        <ArrowLeft className="h-4 w-4" /> Back
      </Button>

      {/* Score header */}
      <Card className="overflow-hidden hover:translate-y-0">
        <CardContent className="flex flex-col items-start gap-6 p-7 pt-7 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-5">
            <ScoreRing score={match.score} size={88} strokeWidth={8} />
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[hsl(var(--secondary))/0.10] text-[hsl(var(--secondary))]">
                  <Sparkles className="h-4 w-4" />
                </span>
                <h1 className="text-[24px] font-semibold tracking-display text-[hsl(var(--foreground))]">AI Match</h1>
              </div>
              <p className="mt-1 max-w-xl text-[13.5px] leading-relaxed text-[hsl(var(--muted-foreground))]">
                {match.reason || "This pairing was surfaced by the hybrid matching engine."}
              </p>
              <div className="mt-3 flex items-center gap-2">
                <MatchStatusBadge status={match.status} />
                {b?.mode && <Badge variant="outline">mode: {b.mode}</Badge>}
                {b?.categoryGate !== undefined && b.categoryGate < 1 && (
                  <Badge variant="warning">cross-category ×{b.categoryGate}</Badge>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Breakdown + evidence */}
      <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
        <Card className="hover:translate-y-0">
          <CardContent className="space-y-4 p-6 pt-6">
            <h2 className="text-[15px] font-semibold text-[hsl(var(--foreground))]">Score breakdown</h2>
            <SignalBar label="Text similarity" value={match.textScore} />
            <SignalBar label="Image similarity" value={match.imageScore} />
            <SignalBar label="Attribute match" value={match.attributeScore} />

            {match.matchedAttributes?.length > 0 && (
              <div className="pt-2">
                <p className="mb-2 text-[12px] font-semibold text-[hsl(var(--muted-foreground))]">Matched attributes</p>
                <div className="flex flex-wrap gap-2">
                  {match.matchedAttributes.map((a) => (
                    <Badge key={a} variant="success">
                      {a}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {b?.attributes && Object.keys(b.attributes).length > 0 && (
              <div className="border-t border-border pt-4">
                <p className="mb-2.5 text-[12px] font-semibold text-[hsl(var(--muted-foreground))]">
                  Per-attribute score
                </p>
                <div className="space-y-2.5">
                  {Object.entries(b.attributes).map(([key, val]) => (
                    <SignalBar key={key} label={key.replace(/_/g, " ")} value={val} />
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <EvidenceCard item={match.lostItem} />
            <EvidenceCard item={match.foundItem} />
          </div>

          {actionError && (
            <div className="flex items-start gap-2.5 rounded-xl border border-[hsl(var(--destructive))/0.25] bg-[hsl(var(--destructive))/0.07] px-3.5 py-3 text-[13px] text-[hsl(var(--destructive))]">
              <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{actionError}</span>
            </div>
          )}

          <Card className="hover:translate-y-0">
            <CardContent className="p-6 pt-6">
              <h2 className="mb-4 text-[15px] font-semibold text-[hsl(var(--foreground))]">Your decision</h2>
              <div className="flex flex-wrap gap-3">
                <Button
                  variant="success"
                  onClick={() => setStatus("accepted")}
                  disabled={match.status === "accepted" || actionLoading !== null}
                >
                  {actionLoading === "accepted" ? <Spinner /> : <Check className="h-4 w-4" />}
                  Accept match
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setStatus("rejected")}
                  disabled={match.status === "rejected" || actionLoading !== null}
                >
                  {actionLoading === "rejected" ? <Spinner /> : <X className="h-4 w-4" />}
                  Reject
                </Button>
                <Button variant="outline" onClick={rematch} disabled={actionLoading !== null}>
                  {actionLoading === "rematch" ? <Spinner /> : <RefreshCw className="h-4 w-4" />}
                  Re-run matching
                </Button>
              </div>

              <div className="mt-5 border-t border-border pt-5">
                <Button asChild className="w-full">
                  <Link to={`/items/${match.foundItem._id}`}>
                    <Handshake className="h-4 w-4" /> Open found item to claim
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
