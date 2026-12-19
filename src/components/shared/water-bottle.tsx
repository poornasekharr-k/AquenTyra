"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface WaterBottleProps {
  currentMl: number;
  goalMl: number | null;
  className?: string;
  compact?: boolean;
}

export function WaterBottle({ currentMl, goalMl, className, compact = false }: WaterBottleProps) {
  const uid = React.useId();
  const effectiveGoal = goalMl && goalMl > 0 ? goalMl : Math.max(currentMl, 1500);
  const pct = Math.min(100, Math.max(0, Math.round((currentMl / effectiveGoal) * 100)));
  // Inside SVG viewBox height 220, liquid occupies y=52..206 (height 154)
  const liquidTop = 206 - (154 * pct) / 100;

  return (
    <div
      className={cn("bottle relative flex items-center justify-center select-none", className)}
      role="img"
      aria-label={
        goalMl
          ? `Water bottle showing ${currentMl} ml of your ${goalMl} ml target (${pct}%)`
          : `Water bottle showing ${currentMl} ml logged today`
      }
    >
      <svg
        viewBox="0 0 140 220"
        className={cn(compact ? "h-40 w-28" : "h-56 w-36")}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <clipPath id={uid+"-bottle-clip"}>
            <rect x="26" y="48" width="88" height="158" rx="28" />
          </clipPath>
          <linearGradient id={uid+"-water-grad"} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#22d3ee" />
            <stop offset="55%" stopColor="#087acc" />
            <stop offset="100%" stopColor="#095eba" />
          </linearGradient>
          <linearGradient id={uid+"-glass-shine"} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.55" />
            <stop offset="35%" stopColor="#ffffff" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.22" />
          </linearGradient>
        </defs>

        {/* Cap */}
        <rect x="50" y="12" width="40" height="20" rx="6" fill="#0e7490" />
        <rect x="44" y="28" width="52" height="14" rx="5" fill="#0891b2" />
        <path d="M46 42H94V52H46V42Z" fill="#cffafe" fillOpacity="0.7" />

        {/* Bottle outer shell */}
        <rect
          x="26"
          y="48"
          width="88"
          height="158"
          rx="28"
          fill="#ebf8fc"
          stroke="#0891b2"
          strokeOpacity="0.35"
          strokeWidth="3"
        />

        {/* Animated water fill */}
        <g clipPath={"url(#"+uid+"-bottle-clip)"}>
          <rect
            x="24"
            y={liquidTop}
            width="92"
            height={220 - liquidTop}
            fill={"url(#"+uid+"-water-grad)"}
            className="transition-all duration-700 ease-out"
          />
          {pct > 0 && pct < 100 && (
            <g className="wave-height" style={{transform:`translateY(${liquidTop - 8}px)`}}>
              <path
                className="aq-wave-animate"
                d="M0 8 Q 22 0 44 8 T 88 8 T 132 8 T 176 8 T 220 8 T 264 8 V 24 H 0 Z"
                fill="#67e8f9"
                fillOpacity="0.55"
              />
            </g>
          )}
          {/* Subtle bubbles */}
          {pct > 18 && (
            <>
              <circle cx="52" cy={Math.min(190, liquidTop + 34)} r="3" fill="#ffffff" fillOpacity="0.45" />
              <circle cx="88" cy={Math.min(194, liquidTop + 52)} r="2.5" fill="#ffffff" fillOpacity="0.35" />
              <circle cx="68" cy={Math.min(186, liquidTop + 18)} r="2" fill="#ffffff" fillOpacity="0.5" />
            </>
          )}
        </g>

        {/* Measurement tick marks */}
        {[25, 50, 75].map((tick) => {
          const y = 206 - (154 * tick) / 100;
          return (
            <line
              key={tick}
              x1="96"
              y1={y}
              x2="108"
              y2={y}
              stroke="#0c2340"
              strokeOpacity="0.25"
              strokeWidth="2"
              strokeLinecap="round"
            />
          );
        })}

        {/* Glass shine */}
        <rect x="34" y="58" width="12" height="136" rx="6" fill={"url(#"+uid+"-glass-shine)"} />
      </svg>

      {/* Center overlay readout */}
      <div className="bottle-label absolute inset-0 flex flex-col items-center justify-center pt-10 pointer-events-none">
        <span
          className={cn(
            "font-display font-extrabold drop-shadow-sm tabular-nums",
            compact ? "text-lg" : "text-2xl",
            pct > 45 ? "text-white" : "text-[var(--aq-navy)]"
          )}
        >
          {goalMl ? `${pct}%` : `${currentMl}`}
        </span>
        <span
          className={cn(
            "text-[11px] font-semibold",
            pct > 45 ? "text-cyan-50" : "text-[var(--aq-muted)]"
          )}
        >
          {goalMl ? `${currentMl} ml` : "ml logged"}
        </span>
      </div>
    </div>
  );
}
