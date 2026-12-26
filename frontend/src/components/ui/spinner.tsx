import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn("h-4 w-4 animate-spin", className)} />;
}

export function PageLoader({ label = "Loading" }: { label?: string }) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-[hsl(var(--muted-foreground))]">
      <Loader2 className="h-7 w-7 animate-spin text-[hsl(var(--primary))]" />
      <p className="text-sm">{label}…</p>
    </div>
  );
}
