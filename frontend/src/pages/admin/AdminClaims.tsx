import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Check, ExternalLink, FileCheck2, MessageSquare, ShieldQuestion, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/common/EmptyState";
import { ClaimStatusBadge } from "@/components/common/StatusBadge";
import { Pagination } from "@/components/common/Pagination";
import { listClaims, reviewClaim } from "@/services/adminService";
import { formatDateTime } from "@/lib/format";
import { ApiError } from "@/lib/api";
import type { Claim, Pagination as PaginationType } from "@/types";

const ALL = "__all__";
const STATUS_OPTIONS = ["pending", "approved", "rejected"];
const NOTE_MAX = 500;

export default function AdminClaims() {
  const [claims, setClaims] = useState<Claim[]>([]);
  const [pagination, setPagination] = useState<PaginationType | null>(null);
  const [status, setStatus] = useState(ALL);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const [rejectTarget, setRejectTarget] = useState<Claim | null>(null);
  const [rejectNote, setRejectNote] = useState("");
  const [dialogError, setDialogError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await listClaims({ page, limit: 10, status: status !== ALL ? status : undefined });
      setClaims(data.items);
      setPagination(data.pagination);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load claims.");
      setClaims([]);
    } finally {
      setLoading(false);
    }
  }, [page, status]);

  useEffect(() => {
    void load();
  }, [load]);

  const approve = async (claim: Claim) => {
    setBusyId(claim._id);
    setError("");
    try {
      const updated = await reviewClaim(claim._id, { status: "approved" });
      setClaims((prev) => prev.map((c) => (c._id === claim._id ? updated : c)));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Approval failed.");
    } finally {
      setBusyId(null);
    }
  };

  const confirmReject = async () => {
    if (!rejectTarget) return;
    setBusyId(rejectTarget._id);
    setDialogError("");
    try {
      const updated = await reviewClaim(rejectTarget._id, {
        status: "rejected",
        reviewNote: rejectNote.trim() || undefined,
      });
      setClaims((prev) => prev.map((c) => (c._id === rejectTarget._id ? updated : c)));
      setRejectTarget(null);
      setRejectNote("");
    } catch (err) {
      setDialogError(err instanceof ApiError ? err.message : "Rejection failed.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-display text-[hsl(var(--foreground))]">Claim review</h1>
        <p className="mt-1 text-[14px] text-[hsl(var(--muted-foreground))]">
          Approve or reject ownership claims. Approving marks the item as recovered.
        </p>
      </div>

      <div className="flex flex-col gap-4 rounded-card border border-border bg-card p-5 shadow-card sm:flex-row sm:items-end">
        <div className="space-y-2 sm:w-52">
          <Label>Status</Label>
          <Select value={status} onValueChange={(v) => { setStatus(v); setPage(1); }}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All claims</SelectItem>
              {STATUS_OPTIONS.map((s) => (
                <SelectItem key={s} value={s} className="capitalize">
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-[hsl(var(--destructive))/0.25] bg-[hsl(var(--destructive))/0.07] px-3.5 py-3 text-[13px] text-[hsl(var(--destructive))]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-[168px] rounded-card" />
          ))}
        </div>
      ) : claims.length === 0 ? (
        <EmptyState
          icon={FileCheck2}
          title="No claims here"
          description="When users file ownership claims, they'll appear here for review."
        />
      ) : (
        <>
          <div className="space-y-3">
            {claims.map((claim) => (
              <Card key={claim._id} className="hover:translate-y-0">
                <CardContent className="p-5 pt-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="mb-1.5 flex flex-wrap items-center gap-2">
                        <ClaimStatusBadge status={claim.status} />
                        {claim.claimant && (
                          <span className="text-[12px] text-[hsl(var(--muted-foreground))]">
                            by {claim.claimant.name} · {claim.claimant.email}
                          </span>
                        )}
                      </div>
                      <Link
                        to={`/items/${claim.item?._id}`}
                        className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-[hsl(var(--foreground))] hover:text-[hsl(var(--primary))]"
                      >
                        {claim.item?.title ?? "Item"} <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                      <p className="mt-0.5 text-[12px] text-[hsl(var(--muted-foreground))]">
                        {claim.item?.category} · {claim.item?.location}
                      </p>
                    </div>
                    <span className="shrink-0 text-[12px] text-[hsl(var(--muted-foreground))]">
                      {formatDateTime(claim.createdAt)}
                    </span>
                  </div>

                  <div className="mt-3 space-y-2">
                    <div className="flex items-start gap-2.5 rounded-xl bg-[hsl(var(--muted))/0.5] px-3.5 py-3">
                      <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(var(--muted-foreground))]" />
                      <p className="text-[13px] leading-relaxed text-[hsl(var(--foreground))]">{claim.message}</p>
                    </div>
                    {claim.proofDetails && (
                      <div className="flex items-start gap-2.5 rounded-xl bg-[hsl(var(--muted))/0.5] px-3.5 py-3">
                        <ShieldQuestion className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(var(--muted-foreground))]" />
                        <p className="text-[13px] leading-relaxed text-[hsl(var(--muted-foreground))]">
                          <span className="font-medium text-[hsl(var(--foreground))]">Proof:</span> {claim.proofDetails}
                        </p>
                      </div>
                    )}
                  </div>

                  {claim.status === "pending" ? (
                    <div className="mt-4 flex flex-wrap gap-3">
                      <Button variant="success" size="sm" disabled={busyId === claim._id} onClick={() => approve(claim)}>
                        <Check className="h-4 w-4" /> Approve
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={busyId === claim._id}
                        onClick={() => {
                          setRejectTarget(claim);
                          setRejectNote("");
                          setDialogError("");
                        }}
                      >
                        <X className="h-4 w-4" /> Reject
                      </Button>
                    </div>
                  ) : claim.reviewNote ? (
                    <p className="mt-4 text-[12px] text-[hsl(var(--muted-foreground))]">
                      <span className="font-medium">Reviewer note:</span> {claim.reviewNote}
                    </p>
                  ) : null}
                </CardContent>
              </Card>
            ))}
          </div>
          {pagination && <Pagination pagination={pagination} onPageChange={setPage} />}
        </>
      )}

      <Dialog open={Boolean(rejectTarget)} onOpenChange={(open) => !open && setRejectTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Reject this claim?</DialogTitle>
            <DialogDescription>
              The claimant will be notified. You can add an optional reason for your decision.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="note">Reviewer note (optional)</Label>
            <Textarea
              id="note"
              value={rejectNote}
              onChange={(e) => setRejectNote(e.target.value.slice(0, NOTE_MAX))}
              placeholder="e.g. Proof details didn't match the item."
            />
            <p className="text-right text-[11px] text-[hsl(var(--muted-foreground))]">
              {rejectNote.length}/{NOTE_MAX}
            </p>
          </div>
          {dialogError && (
            <div className="rounded-xl border border-[hsl(var(--destructive))/0.25] bg-[hsl(var(--destructive))/0.07] px-3.5 py-2.5 text-[12.5px] text-[hsl(var(--destructive))]">
              {dialogError}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectTarget(null)} disabled={busyId !== null}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmReject} disabled={busyId !== null}>
              Reject claim
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
