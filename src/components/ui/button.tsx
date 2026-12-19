import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "aq-button inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--aq-ring)] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.99] cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "aq-primary-btn bg-[#0075b6] text-white shadow-sm hover:bg-[#0e7490] dark:bg-[#22d3ee] dark:text-[#06202e] dark:hover:bg-[#67e8f9]",
        teal:
          "bg-[#007c78] text-white shadow-sm hover:bg-[#0f766e] dark:bg-[#2dd4bf] dark:text-[#042f2e]",
        secondary:
          "bg-[var(--aq-surface-muted)] text-[var(--aq-navy)] hover:brightness-95 border border-[var(--aq-border)]",
        outline:
          "border border-[var(--aq-border)] bg-[var(--aq-surface)] text-[var(--aq-navy)] hover:bg-[var(--aq-surface-muted)]",
        ghost:
          "text-[var(--aq-navy)] hover:bg-[var(--aq-surface-muted)]",
        destructive:
          "bg-[#be123c] text-white hover:bg-[#9f1239]",
      },
      size: {
        default: "h-11 px-5 text-sm",
        sm: "min-h-11 px-3.5 text-sm rounded-xl",
        lg: "h-12 px-7 text-base rounded-2xl",
        icon: "h-11 w-11 rounded-xl",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { buttonVariants };
