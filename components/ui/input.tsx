import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        "h-12 w-full rounded-none border-2 border-input bg-black px-3 font-mono text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-white focus:shadow-[4px_4px_0_#fff]",
        className
      )}
      {...props}
    />
  )
);
Input.displayName = "Input";
