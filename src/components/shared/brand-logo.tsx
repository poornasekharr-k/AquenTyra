import React from "react";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  className?: string;
  showTagline?: boolean;
  size?: "sm" | "md" | "lg";
}

export function BrandLogo({ className, showTagline = false, size = "md" }: BrandLogoProps) {
  const gradientId = React.useId();
  const iconSize = size === "sm" ? 32 : size === "lg" ? 44 : 38;
  const textClass =
    size === "sm" ? "text-base" : size === "lg" ? "text-2xl" : "text-lg";

  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0 drop-shadow-sm"
      >
        <defs>
          <linearGradient id={gradientId} x1="6" y1="4" x2="42" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#06b6d4" />
            <stop offset="55%" stopColor="#0089d6" />
            <stop offset="100%" stopColor="#095bc3" />
          </linearGradient>
        </defs>
        <rect width="48" height="48" rx="14" fill={`url(#${gradientId})`} />
        <path
          d="M24 10C24 10 13.5 22.1 13.5 29.2C13.5 35.1 18.2 39.5 24 39.5C29.8 39.5 34.5 35.1 34.5 29.2C34.5 22.1 24 10 24 10Z"
          fill="white"
          fillOpacity="0.96"
        />
        <path
          d="M18.2 29.4C18.5 32.5 20.9 34.8 24 35.1"
          stroke="#0891b2"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle cx="29.5" cy="24.5" r="2.1" fill="#14b8a6" fillOpacity="0.85" />
      </svg>
      <span className="flex flex-col leading-tight">
        <span className={cn("font-display font-extrabold tracking-[-.025em] text-[var(--aq-navy)]", textClass)}>
          AQUENTYRA
        </span>
        {showTagline && (
          <span className="text-[11px] font-medium text-[var(--aq-muted)]">
            Small Habits. Healthier Days.
          </span>
        )}
      </span>
    </span>
  );
}
