import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-card border border-dashed border-border bg-[hsl(var(--muted))/0.3] px-6 py-14 text-center",
        className
      )}
    >
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-[10px] bg-[hsl(var(--primary))/0.10] text-[hsl(var(--primary))]">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="text-[15px] font-semibold text-[hsl(var(--foreground))]">{title}</h3>
      {description && <p className="mt-1.5 max-w-md text-sm text-[hsl(var(--muted-foreground))]">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
