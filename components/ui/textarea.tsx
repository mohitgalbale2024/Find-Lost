import * as React from "react"
import { cn } from "@/lib/utils"

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        className={cn(
          "flex min-h-[120px] w-full rounded-input border border-input bg-background px-4 py-3 text-[15px] leading-6 text-[hsl(var(--foreground))] ring-offset-background placeholder:text-[hsl(215_16%_65%)] focus-visible:outline-none focus-visible:border-[hsl(var(--ring))] focus-visible:ring-4 focus-visible:ring-[hsl(var(--ring))/0.12] disabled:cursor-not-allowed disabled:opacity-50 transition-all duration-200 ease-out",
          className
        )}
        {...props}
      />
    )
  }
)
Textarea.displayName = "Textarea"

export { Textarea }
