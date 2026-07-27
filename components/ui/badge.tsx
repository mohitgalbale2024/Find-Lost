import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex items-center rounded-[10px] px-2.5 py-1 text-[11px] font-semibold leading-none tracking-wide transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default:
          "bg-[hsl(var(--primary))/0.10] text-[hsl(var(--primary))] border border-[hsl(var(--primary))/0.20]",
        secondary:
          "bg-[hsl(var(--muted))] text-[hsl(var(--foreground))] border border-[hsl(var(--border))]",
        destructive:
          "bg-[hsl(var(--destructive))/0.10] text-[hsl(var(--destructive))] border border-[hsl(var(--destructive))/0.20]",
        outline:
          "text-[hsl(var(--foreground))] border border-[hsl(var(--border))]",
        success:
          "bg-[hsl(var(--success))/0.10] text-[hsl(var(--success))] border border-[hsl(var(--success))/0.20]",
        warning:
          "bg-[hsl(var(--warning))/0.10] text-[hsl(var(--warning))] border border-[hsl(var(--warning))/0.22]",
        info:
          "bg-[hsl(var(--info))/0.10] text-[hsl(var(--info))] border border-[hsl(var(--info))/0.22]",
        ai:
          "bg-[hsl(var(--secondary))/0.10] text-[hsl(var(--secondary))] border border-[hsl(var(--secondary))/0.22]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  )
}

export { Badge, badgeVariants }
