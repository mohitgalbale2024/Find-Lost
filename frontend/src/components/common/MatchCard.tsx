import { Link } from "react-router-dom";
import { ArrowLeftRight, ImageIcon, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ScoreRing } from "@/components/common/ScoreRing";
import { MatchStatusBadge } from "@/components/common/StatusBadge";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Item, Match } from "@/types";

function MiniItem({ item, label }: { item: Item; label: string }) {
  const thumb = item.images?.[0]?.url;
  return (
    <div className="flex min-w-0 flex-1 items-center gap-3">
      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-[hsl(var(--muted))]">
        {thumb ? (
          <img src={thumb} alt={item.title} loading="lazy" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[hsl(var(--muted-foreground))]">
            <ImageIcon className="h-5 w-5 opacity-50" />
          </div>
        )}
      </div>
      <div className="min-w-0">
        <Badge variant={label === "Lost" ? "destructive" : "success"} className="mb-1">
          {label}
        </Badge>
        <p className="truncate text-[14px] font-semibold text-[hsl(var(--foreground))]">{item.title}</p>
        <p className="truncate text-[12px] text-[hsl(var(--muted-foreground))]">
          {item.location} · {formatDate(item.date)}
        </p>
      </div>
    </div>
  );
}

export function MatchCard({
  match,
  to,
  className,
}: {
  match: Match;
  to?: string;
  className?: string;
}) {
  const content = (
    <div
      className={cn(
        "rounded-card border border-border bg-card p-5 shadow-card transition-all duration-300 ease-soft-saas",
        to && "hover:-translate-y-0.5 hover:shadow-card-hover",
        className
      )}
    >
      <div className="mb-4 flex items-start justify-between gap-4">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[hsl(var(--secondary))/0.10] text-[hsl(var(--secondary))]">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[13px] font-semibold text-[hsl(var(--foreground))]">AI Match</p>
            <p className="text-[11px] text-[hsl(var(--muted-foreground))]">
              Text {Math.round(match.textScore)}% · Image {Math.round(match.imageScore)}% · Attr{" "}
              {Math.round(match.attributeScore)}%
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <MatchStatusBadge status={match.status} />
          <ScoreRing score={match.score} size={56} />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <MiniItem item={match.lostItem} label="Lost" />
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[hsl(var(--muted))] text-[hsl(var(--muted-foreground))]">
          <ArrowLeftRight className="h-4 w-4" />
        </div>
        <MiniItem item={match.foundItem} label="Found" />
      </div>

      {match.reason && (
        <p className="mt-4 line-clamp-2 rounded-lg bg-[hsl(var(--muted))/0.5] px-3 py-2 text-[12px] leading-relaxed text-[hsl(var(--muted-foreground))]">
          {match.reason}
        </p>
      )}
    </div>
  );

  if (to) {
    return (
      <Link to={to} className="block">
        {content}
      </Link>
    );
  }
  return content;
}
