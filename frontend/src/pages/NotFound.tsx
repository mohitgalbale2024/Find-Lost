import { Link } from "react-router-dom";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="container flex flex-1 flex-col items-center justify-center py-24 text-center">
      <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[hsl(var(--primary))/0.10] text-[hsl(var(--primary))]">
        <Compass className="h-8 w-8" />
      </div>
      <p className="text-[52px] font-bold leading-none tracking-display text-[hsl(var(--foreground))]">404</p>
      <h1 className="mt-2 text-[20px] font-semibold text-[hsl(var(--foreground))]">This page went missing too</h1>
      <p className="mt-2 max-w-md text-[14px] text-[hsl(var(--muted-foreground))]">
        We couldn't find what you were looking for. Let's get you back on track.
      </p>
      <div className="mt-7 flex gap-3">
        <Button asChild>
          <Link to="/">Back home</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/found">Browse found items</Link>
        </Button>
      </div>
    </div>
  );
}
