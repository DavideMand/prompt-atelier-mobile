import * as React from "react";
import { cn } from "@/lib/utils";

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      "h-12 w-full rounded-none border-2 border-input bg-black px-3 font-mono text-sm text-foreground outline-none transition focus:border-white focus:shadow-[4px_4px_0_#fff]",
      className
    )}
    {...props}
  >
    {children}
  </select>
));
Select.displayName = "Select";
