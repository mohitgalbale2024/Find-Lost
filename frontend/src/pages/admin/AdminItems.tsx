import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ExternalLink, PackageSearch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EmptyState } from "@/components/common/EmptyState";
import { ItemStatusBadge } from "@/components/common/StatusBadge";
import { Pagination } from "@/components/common/Pagination";
import { listReports } from "@/services/adminService";
import { formatDate } from "@/lib/format";
import type { Item, Pagination as PaginationType } from "@/types";

const ALL = "__all__";
const STATUS_OPTIONS = ["open", "matched", "claimed", "recovered", "closed"];

export default function AdminItems() {
  const [items, setItems] = useState<Item[]>([]);
  const [pagination, setPagination] = useState<PaginationType | null>(null);
  const [type, setType] = useState(ALL);
  const [status, setStatus] = useState(ALL);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await listReports({
        page,
        limit: 12,
        type: type !== ALL ? type : undefined,
        status: status !== ALL ? status : undefined,
      });
      setItems(data.items);
      setPagination(data.pagination);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load reports.");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [page, type, status]);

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
        <h1 className="text-[24px] font-semibold tracking-display text-[hsl(var(--foreground))]">All reports</h1>
        <p className="mt-1 text-[14px] text-[hsl(var(--muted-foreground))]">
          Every lost and found report on the platform.
        </p>
      </div>

      <div className="flex flex-col gap-4 rounded-card border border-border bg-card p-5 shadow-card sm:flex-row sm:items-end">
        <div className="space-y-2 sm:w-52">
          <Label>Type</Label>
          <Select value={type} onValueChange={reset(setType)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All types</SelectItem>
              <SelectItem value="lost">Lost</SelectItem>
              <SelectItem value="found">Found</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2 sm:w-52">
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
      </div>

      {loading ? (
        <div className="space-y-2.5">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-[68px] rounded-card" />
          ))}
        </div>
      ) : error ? (
        <EmptyState icon={PackageSearch} title="Couldn't load reports" description={error} action={<Button onClick={() => void load()}>Try again</Button>} />
      ) : items.length === 0 ? (
        <EmptyState icon={PackageSearch} title="No reports found" description="Adjust the filters to see other reports." />
      ) : (
        <>
          <Card className="overflow-hidden hover:translate-y-0">
            <CardContent className="p-0">
              <div className="hidden grid-cols-[2.4fr_1fr_1.4fr_1fr_1fr_0.6fr] gap-4 border-b border-border px-5 py-3 text-[11.5px] font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))] lg:grid">
                <span>Item</span>
                <span>Type</span>
                <span>Location</span>
                <span>Date</span>
                <span>Status</span>
                <span className="text-right">Open</span>
              </div>

              <div className="divide-y divide-border">
                {items.map((item) => (
                  <div
                    key={item._id}
                    className="grid grid-cols-1 gap-3 px-5 py-4 lg:grid-cols-[2.4fr_1fr_1.4fr_1fr_1fr_0.6fr] lg:items-center lg:gap-4"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-[hsl(var(--muted))]">
                        {item.images?.[0]?.url ? (
                          <img src={item.images[0].url} alt={item.title} className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[hsl(var(--muted-foreground))]">
                            <PackageSearch className="h-4 w-4 opacity-50" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-medium text-[hsl(var(--foreground))]">{item.title}</p>
                        <p className="truncate text-[12px] text-[hsl(var(--muted-foreground))]">{item.category}</p>
                      </div>
                    </div>

                    <div>
                      <Badge variant={item.type === "lost" ? "destructive" : "success"}>
                        {item.type === "lost" ? "Lost" : "Found"}
                      </Badge>
                    </div>

                    <p className="truncate text-[13px] text-[hsl(var(--muted-foreground))]">{item.location}</p>
                    <p className="text-[13px] text-[hsl(var(--muted-foreground))]">{formatDate(item.date)}</p>

                    <div>
                      <ItemStatusBadge status={item.status} />
                    </div>

                    <div className="flex lg:justify-end">
                      <Button asChild variant="ghost" size="icon" className="h-8 w-8">
                        <Link to={`/items/${item._id}`} title="Open item">
                          <ExternalLink className="h-4 w-4" />
                        </Link>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {pagination && <Pagination pagination={pagination} onPageChange={setPage} />}
        </>
      )}
    </div>
  );
}
