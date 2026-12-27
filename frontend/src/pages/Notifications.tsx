import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bell,
  BellRing,
  CheckCheck,
  Trash2,
  Sparkles,
  FileCheck2,
  CircleCheck,
  CircleX,
  PackageSearch,
  Info,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { EmptyState } from "@/components/common/EmptyState";
import { Pagination } from "@/components/common/Pagination";
import { listNotifications, markRead, markAllRead, deleteNotification } from "@/services/notificationService";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { AppNotification, Pagination as PaginationType } from "@/types";

const ICONS: Record<AppNotification["type"], { icon: LucideIcon; className: string }> = {
  match: { icon: Sparkles, className: "bg-[hsl(var(--secondary))/0.10] text-[hsl(var(--secondary))]" },
  claim_submitted: { icon: FileCheck2, className: "bg-[hsl(var(--warning))/0.12] text-[hsl(var(--warning))]" },
  claim_approved: { icon: CircleCheck, className: "bg-[hsl(var(--success))/0.12] text-[hsl(var(--success))]" },
  claim_rejected: { icon: CircleX, className: "bg-[hsl(var(--destructive))/0.10] text-[hsl(var(--destructive))]" },
  item_status: { icon: PackageSearch, className: "bg-[hsl(var(--info))/0.12] text-[hsl(var(--info))]" },
  system: { icon: Info, className: "bg-[hsl(var(--muted))] text-[hsl(var(--muted-foreground))]" },
};

export default function Notifications() {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [pagination, setPagination] = useState<PaginationType | null>(null);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await listNotifications({ page, limit: 10, unread: unreadOnly });
      setNotifications(data.items);
      setPagination(data.pagination);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load notifications.");
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  }, [page, unreadOnly]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleMarkRead = async (id: string) => {
    setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
    try {
      await markRead(id);
      if (unreadOnly) void load();
    } catch {
      void load();
    }
  };

  const handleMarkAll = async () => {
    try {
      await markAllRead();
      void load();
    } catch {
      /* surfaces on next load */
    }
  };

  const handleDelete = async (id: string) => {
    setNotifications((prev) => prev.filter((n) => n._id !== id));
    try {
      await deleteNotification(id);
      if (notifications.length === 1 && page > 1) setPage((p) => p - 1);
    } catch {
      void load();
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[24px] font-semibold tracking-display text-[hsl(var(--foreground))]">Notifications</h1>
          <p className="mt-1 text-[14px] text-[hsl(var(--muted-foreground))]">
            Updates on matches, claims and item status.
          </p>
        </div>
        <Button variant="outline" onClick={handleMarkAll} disabled={loading || unreadCount === 0}>
          <CheckCheck className="h-4 w-4" /> Mark all read
        </Button>
      </div>

      <div className="flex items-center gap-2.5">
        <Switch id="unread" checked={unreadOnly} onCheckedChange={(v) => { setUnreadOnly(v); setPage(1); }} />
        <Label htmlFor="unread" className="cursor-pointer text-[13px] text-[hsl(var(--muted-foreground))]">
          Show unread only
        </Label>
      </div>

      {loading ? (
        <div className="space-y-2.5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-[84px] rounded-card" />
          ))}
        </div>
      ) : error ? (
        <EmptyState icon={Bell} title="Couldn't load notifications" description={error} action={<Button onClick={() => void load()}>Try again</Button>} />
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={unreadOnly ? BellRing : Bell}
          title={unreadOnly ? "No unread notifications" : "You're all caught up"}
          description="Match alerts and claim updates will land here."
        />
      ) : (
        <>
          <div className="space-y-2.5">
            {notifications.map((n) => {
              const { icon: Icon, className } = ICONS[n.type] ?? ICONS.system;
              const body = (
                <div className="flex items-start gap-3.5">
                  <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", className)}>
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-[14px] font-semibold text-[hsl(var(--foreground))]">{n.title}</p>
                      {!n.isRead && <span className="h-2 w-2 shrink-0 rounded-full bg-[hsl(var(--primary))]" />}
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-[13px] text-[hsl(var(--muted-foreground))]">{n.message}</p>
                    <p className="mt-1 text-[11px] text-[hsl(var(--muted-foreground))]">{timeAgo(n.createdAt)}</p>
                  </div>
                </div>
              );

              return (
                <Card
                  key={n._id}
                  className={cn("hover:translate-y-0", !n.isRead && "border-[hsl(var(--primary))/0.3] bg-[hsl(var(--primary))/0.03]")}
                >
                  <CardContent className="flex items-start gap-2 p-4 pt-4">
                    {n.link ? (
                      <Link to={n.link} className="min-w-0 flex-1" onClick={() => !n.isRead && handleMarkRead(n._id)}>
                        {body}
                      </Link>
                    ) : (
                      <div className="min-w-0 flex-1">{body}</div>
                    )}

                    <div className="flex shrink-0 flex-col items-center gap-1">
                      {!n.isRead && (
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleMarkRead(n._id)} title="Mark as read">
                          <CheckCheck className="h-4 w-4" />
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--destructive))]"
                        onClick={() => handleDelete(n._id)}
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
          {pagination && <Pagination pagination={pagination} onPageChange={setPage} />}
        </>
      )}
    </div>
  );
}
