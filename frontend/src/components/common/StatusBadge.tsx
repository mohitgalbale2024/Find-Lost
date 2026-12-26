import { Badge, type BadgeProps } from "@/components/ui/badge";
import type { ClaimStatus, ItemStatus, MatchStatus } from "@/types";

const ITEM_STATUS: Record<ItemStatus, { label: string; variant: BadgeProps["variant"] }> = {
  open: { label: "Open", variant: "info" },
  matched: { label: "Matched", variant: "ai" },
  claimed: { label: "Claimed", variant: "warning" },
  recovered: { label: "Recovered", variant: "success" },
  closed: { label: "Closed", variant: "secondary" },
};

const CLAIM_STATUS: Record<ClaimStatus, { label: string; variant: BadgeProps["variant"] }> = {
  pending: { label: "Pending", variant: "warning" },
  approved: { label: "Approved", variant: "success" },
  rejected: { label: "Rejected", variant: "destructive" },
};

const MATCH_STATUS: Record<MatchStatus, { label: string; variant: BadgeProps["variant"] }> = {
  pending: { label: "Pending", variant: "info" },
  accepted: { label: "Accepted", variant: "success" },
  rejected: { label: "Rejected", variant: "secondary" },
  confirmed: { label: "Confirmed", variant: "ai" },
};

export function ItemStatusBadge({ status }: { status: ItemStatus }) {
  const cfg = ITEM_STATUS[status] ?? ITEM_STATUS.open;
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

export function ClaimStatusBadge({ status }: { status: ClaimStatus }) {
  const cfg = CLAIM_STATUS[status] ?? CLAIM_STATUS.pending;
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

export function MatchStatusBadge({ status }: { status: MatchStatus }) {
  const cfg = MATCH_STATUS[status] ?? MATCH_STATUS.pending;
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}
