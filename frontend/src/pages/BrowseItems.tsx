import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, PackageSearch, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ItemCard } from "@/components/common/ItemCard";
import { EmptyState } from "@/components/common/EmptyState";
import { Pagination } from "@/components/common/Pagination";
import { CATEGORIES, listItems } from "@/services/itemService";
import type { Item, ItemType, Pagination as PaginationType } from "@/types";

const STATUS_OPTIONS = ["open", "matched", "claimed", "recovered", "closed"];
const ALL = "__all__";

function GridSkeleton() {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="overflow-hidden rounded-card border border-border bg-card">
          <Skeleton className="aspect-[4/3] w-full rounded-none" />
          <div className="space-y-3 p-5">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function BrowseItems({ type }: { type: ItemType }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const isLost = type === "lost";

  const [items, setItems] = useState<Item[]>([]);
  const [pagination, setPagination] = useState<PaginationType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  // Filters are seeded from the URL once (so shared links keep their filters),
  // then owned by component state. `page` stays in the URL across pagination.
  const [q, setQ] = useState(searchParams.get("q") ?? "");
  const [searchInput, setSearchInput] = useState(searchParams.get("q") ?? "");
  const [category, setCategory] = useState(searchParams.get("category") ?? ALL);
  const [location, setLocation] = useState(searchParams.get("location") ?? "");
  const [status, setStatus] = useState(searchParams.get("status") ?? ALL);
  const [dateFrom, setDateFrom] = useState(searchParams.get("dateFrom") ?? "");
  const [dateTo, setDateTo] = useState(searchParams.get("dateTo") ?? "");
  const [page, setPage] = useState(Number(searchParams.get("page") ?? "1") || 1);
  const seeded = useRef(false);

  const activeFilterCount = useMemo(
    () =>
      [category !== ALL, Boolean(location), status !== ALL, Boolean(dateFrom), Boolean(dateTo)].filter(Boolean).length,
    [category, location, status, dateFrom, dateTo]
  );

  // Debounce the search box into the query term.
  useEffect(() => {
    const t = setTimeout(() => setQ(searchInput.trim()), 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  // Any filter/search change resets to page 1 (skip the first run).
  useEffect(() => {
    if (!seeded.current) {
      seeded.current = true;
      return;
    }
    setPage(1);
  }, [q, category, location, status, dateFrom, dateTo]);

  // Fetch whenever the effective query changes.
  useEffect(() => {
    let active = true;
    const run = async () => {
      setLoading(true);
      setError("");
      try {
        const data = await listItems(type, {
          page,
          limit: 9,
          q: q || undefined,
          category: category !== ALL ? category : undefined,
          location: location || undefined,
          status: status !== ALL ? status : undefined,
          dateFrom: dateFrom || undefined,
          dateTo: dateTo || undefined,
        });
        if (!active) return;
        setItems(data.items);
        setPagination(data.pagination);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load items.");
        setItems([]);
        setPagination(null);
      } finally {
        if (active) setLoading(false);
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, [type, page, q, category, location, status, dateFrom, dateTo]);

  const goToPage = (next: number) => {
    setPage(next);
    setSearchParams((prev) => {
      const params = new URLSearchParams(prev);
      if (next <= 1) params.delete("page");
      else params.set("page", String(next));
      return params;
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const clearFilters = () => {
    setCategory(ALL);
    setLocation("");
    setStatus(ALL);
    setDateFrom("");
    setDateTo("");
    setSearchInput("");
    setQ("");
  };

  const hasQuery = activeFilterCount > 0 || Boolean(q);

  return (
    <div className="container py-10">
      <div className="mb-8 flex flex-col gap-2">
        <h1 className="text-[24px] font-semibold tracking-display text-[hsl(var(--foreground))]">
          {isLost ? "Lost items" : "Found items"}
        </h1>
        <p className="text-[14px] text-[hsl(var(--muted-foreground))]">
          {isLost
            ? "Reports of items people are missing. Recognise something? Open it to claim."
            : "Items handed in around campus. Found the owner's item? Open it to help reunite."}
        </p>
      </div>

      <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[hsl(var(--muted-foreground))]" />
          <Input
            placeholder={`Search ${type} items by title, brand, colour…`}
            className="pl-10"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>
        <Button variant="outline" onClick={() => setShowFilters((v) => !v)} className="gap-2 lg:w-auto">
          <SlidersHorizontal className="h-4 w-4" />
          Filters
          {activeFilterCount > 0 && (
            <span className="ml-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[hsl(var(--primary))] px-1 text-[11px] font-semibold text-[hsl(var(--primary-foreground))]">
              {activeFilterCount}
            </span>
          )}
        </Button>
      </div>

      {showFilters && (
        <div className="mb-6 rounded-card border border-border bg-card p-5 shadow-card">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="space-y-2">
              <Label>Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger>
                  <SelectValue placeholder="All categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>All categories</SelectItem>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger>
                  <SelectValue placeholder="Any status" />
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
            <div className="space-y-2">
              <Label>Location</Label>
              <Input placeholder="e.g. Library" value={location} onChange={(e) => setLocation(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>{isLost ? "Lost after" : "Found after"}</Label>
              <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>{isLost ? "Lost before" : "Found before"}</Label>
              <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
            </div>
          </div>
          {activeFilterCount > 0 && (
            <Button variant="ghost" size="sm" className="mt-4" onClick={clearFilters}>
              <X className="h-4 w-4" /> Clear filters
            </Button>
          )}
        </div>
      )}

      {loading ? (
        <GridSkeleton />
      ) : error ? (
        <EmptyState
          icon={X}
          title="Couldn't load items"
          description={error}
          action={<Button onClick={() => setPage((p) => p)}>Try again</Button>}
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={PackageSearch}
          title={`No ${type} items found`}
          description={
            hasQuery
              ? "Try adjusting your search or filters."
              : isLost
                ? "No lost items have been reported yet."
                : "No found items have been reported yet."
          }
          action={
            hasQuery ? (
              <Button variant="outline" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <ItemCard key={item._id} item={item} />
            ))}
          </div>
          {pagination && <Pagination pagination={pagination} onPageChange={goToPage} />}
        </>
      )}
    </div>
  );
}
