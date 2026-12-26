import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Pagination as PaginationType } from "@/types";

export function Pagination({
  pagination,
  onPageChange,
}: {
  pagination: PaginationType;
  onPageChange: (page: number) => void;
}) {
  const { page, totalPages, total } = pagination;
  if (totalPages <= 1) return null;

  return (
    <div className="flex flex-col items-center justify-between gap-3 pt-6 sm:flex-row">
      <p className="text-[13px] text-[hsl(var(--muted-foreground))]">
        Page <span className="font-semibold text-[hsl(var(--foreground))]">{page}</span> of {totalPages} ·{" "}
        {total.toLocaleString()} total
      </p>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" disabled={!pagination.hasPrev} onClick={() => onPageChange(page - 1)}>
          <ChevronLeft className="h-4 w-4" /> Prev
        </Button>
        <Button variant="outline" size="sm" disabled={!pagination.hasNext} onClick={() => onPageChange(page + 1)}>
          Next <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
