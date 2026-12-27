import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ClipboardList, MoreVertical, Pencil, Trash2, PlusCircle, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ItemStatusBadge } from "@/components/common/StatusBadge";
import { EmptyState } from "@/components/common/EmptyState";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { Pagination } from "@/components/common/Pagination";
import { myItems, deleteItem } from "@/services/itemService";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Item, ItemType, Pagination as PaginationType } from "@/types";

const TABS: { value: "all" | ItemType; label: string }[] = [
  { value: "all", label: "All" },
  { value: "lost", label: "Lost" },
  { value: "found", label: "Found" },
];

export default function MyReports() {
  const [tab, setTab] = useState<"all" | ItemType>("all");
  const [items, setItems] = useState<Item[]>([]);
  const [pagination, setPagination] = useState<PaginationType | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toDelete, setToDelete] = useState<Item | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await myItems({ page, limit: 8, type: tab === "all" ? undefined : tab });
      setItems(data.items);
      setPagination(data.pagination);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load your reports.");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [page, tab]);

  useEffect(() => {
    void load();
  }, [load]);

  const changeTab = (next: "all" | ItemType) => {
    setTab(next);
    setPage(1);
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await deleteItem(toDelete._id);
      setToDelete(null);
      // Refetch current page; if it's now empty and not the first page, step back.
      if (items.length === 1 && page > 1) setPage((p) => p - 1);
      else void load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[24px] font-semibold tracking-display text-[hsl(var(--foreground))]">My reports</h1>
          <p className="mt-1 text-[14px] text-[hsl(var(--muted-foreground))]">
            Manage everything you've reported and open its AI matches.
          </p>
        </div>
        <Button asChild>
          <Link to="/report/lost">
            <PlusCircle className="h-4 w-4" /> New report
          </Link>
        </Button>
      </div>

      <div className="inline-flex rounded-[10px] border border-border bg-card p-1">
        {TABS.map(({ value, label }) => (
          <button
            key={value}
            onClick={() => changeTab(value)}
            className={cn(
              "rounded-[7px] px-4 py-1.5 text-[13px] font-medium transition-colors",
              tab === value
                ? "bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))]"
                : "text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]"
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-[92px] rounded-card" />
          ))}
        </div>
      ) : error ? (
        <EmptyState icon={ClipboardList} title="Couldn't load reports" description={error} action={<Button onClick={() => void load()}>Try again</Button>} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No reports here yet"
          description="Reports you create will show up here, along with links to their AI matches."
          action={
            <Button asChild>
              <Link to="/report/lost">Create a report</Link>
            </Button>
          }
        />
      ) : (
        <>
          <div className="space-y-3">
            {items.map((item) => (
              <Card key={item._id}>
                <CardContent className="flex items-center gap-4 p-4 pt-4">
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-[10px] bg-[hsl(var(--muted))]">
                    {item.images?.[0]?.url ? (
                      <img src={item.images[0].url} alt={item.title} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[hsl(var(--muted-foreground))]">
                        <ClipboardList className="h-5 w-5 opacity-50" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={item.type === "lost" ? "destructive" : "success"}>
                        {item.type === "lost" ? "Lost" : "Found"}
                      </Badge>
                      <ItemStatusBadge status={item.status} />
                    </div>
                    <p className="mt-1.5 truncate text-[15px] font-semibold text-[hsl(var(--foreground))]">
                      {item.title}
                    </p>
                    <p className="truncate text-[12.5px] text-[hsl(var(--muted-foreground))]">
                      {item.category} · {item.location} · {formatDate(item.date)}
                    </p>
                  </div>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem asChild>
                        <Link to={`/items/${item._id}`}>
                          <Eye /> View details
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link to={`/report/edit/${item._id}`}>
                          <Pencil /> Edit report
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => setToDelete(item)}
                        className="text-[hsl(var(--destructive))]"
                      >
                        <Trash2 /> Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </CardContent>
              </Card>
            ))}
          </div>

          {pagination && <Pagination pagination={pagination} onPageChange={setPage} />}
        </>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        onOpenChange={(open) => !open && setToDelete(null)}
        title="Delete this report?"
        description={`"${toDelete?.title ?? ""}" and its AI matches will be removed. This can't be undone.`}
        confirmLabel="Delete"
        destructive
        loading={deleting}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
