import * as React from "react";
import { cn } from "@/lib/utils";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-13 w-full rounded-input border border-input bg-background px-4 py-2.5 text-[15px] leading-6 text-[hsl(var(--foreground))] ring-offset-background transition-all duration-200 ease-out placeholder:text-[hsl(215_16%_65%)] focus-visible:outline-none focus-visible:border-[hsl(var(--ring))] focus-visible:ring-4 focus-visible:ring-[hsl(var(--ring))/0.12] disabled:cursor-not-allowed disabled:opacity-50 file:border-0 file:bg-transparent file:text-sm file:font-medium",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export { Input };
