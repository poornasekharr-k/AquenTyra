import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold tracking-tight whitespace-nowrap",
  {
    variants: {
      variant: {
        default: "bg-cyan-100 text-cyan-900 dark:bg-cyan-900/50 dark:text-cyan-200",
        teal: "bg-teal-100 text-teal-900 dark:bg-teal-900/50 dark:text-teal-200",
        amber: "bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200",
        rose: "bg-rose-100 text-rose-900 dark:bg-rose-900/50 dark:text-rose-200",
        slate: "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200",
        outline: "border border-[var(--aq-border)] text-[var(--aq-navy)]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
