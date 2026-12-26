import { Link } from "react-router-dom";
import { MapPin, Calendar, ImageIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ItemStatusBadge } from "@/components/common/StatusBadge";
import { formatDate } from "@/lib/format";
import type { Item } from "@/types";

export function ItemCard({ item }: { item: Item }) {
  const thumb = item.images?.[0]?.url;
  const isLost = item.type === "lost";

  return (
    <Link
      to={`/items/${item._id}`}
      className="group flex flex-col overflow-hidden rounded-card border border-border bg-card shadow-card transition-all duration-300 ease-soft-saas hover:-translate-y-1 hover:shadow-card-hover"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[hsl(var(--muted))]">
        {thumb ? (
          <img
            src={thumb}
            alt={item.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[hsl(var(--muted-foreground))]">
            <ImageIcon className="h-8 w-8 opacity-50" />
          </div>
        )}
        <div className="absolute left-3 top-3 flex gap-1.5">
          <Badge variant={isLost ? "destructive" : "success"}>{isLost ? "Lost" : "Found"}</Badge>
        </div>
        <div className="absolute right-3 top-3">
          <ItemStatusBadge status={item.status} />
        </div>
        {item.images?.length > 1 && (
          <div className="absolute bottom-3 right-3 rounded-md bg-black/55 px-1.5 py-0.5 text-[11px] font-medium text-white backdrop-blur">
            +{item.images.length - 1}
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="mb-1.5 flex items-start justify-between gap-2">
          <h3 className="line-clamp-1 text-[15px] font-semibold tracking-tight text-[hsl(var(--foreground))]">
            {item.title}
          </h3>
        </div>
        <p className="line-clamp-2 text-[13px] leading-relaxed text-[hsl(var(--muted-foreground))]">
          {item.description}
        </p>

        <div className="mt-auto flex items-center gap-4 pt-4 text-[12px] text-[hsl(var(--muted-foreground))]">
          <span className="inline-flex items-center gap-1.5 truncate">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{item.location}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 shrink-0">
            <Calendar className="h-3.5 w-3.5" />
            {formatDate(item.date)}
          </span>
        </div>
      </div>
    </Link>
  );
}
