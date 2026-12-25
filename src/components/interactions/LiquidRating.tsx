"use client";

import React, { useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface LiquidRatingProps {
  value: number;
  onChange: (rating: number) => void;
  className?: string;
}

const STAR_PATH =
  "M12 2.9l2.68 5.65 6.23.82-4.56 4.35 1.15 6.18L12 16.92 6.5 19.9l1.15-6.18L3.09 9.37l6.23-.82L12 2.9z";

export function LiquidRating({ value, onChange, className }: LiquidRatingProps) {
  const uid = useId().replace(/:/g, "");
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [hoverVal, setHoverVal] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);

  const display = hoverVal ?? value;

  const valueFromClientX = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return value;
    const rect = el.getBoundingClientRect();
    const ratio = (clientX - rect.left) / rect.width;
    const raw = Math.max(1, Math.min(5, Math.ceil(ratio * 5)));
    return raw;
  };

  return (
    <div
      className={cn(
        "relative inline-flex h-[74px] w-full max-w-[340px] items-center justify-between rounded-full px-5 select-none",
        "border border-white/15 bg-gradient-to-b from-white/[0.08] to-white/[0.025] shadow-glass backdrop-blur-2xl",
        className
      )}
      style={{
        boxShadow:
          display > 0
            ? `inset 0 1px 0 rgba(255,255,255,0.2), 0 12px 32px -14px rgba(0,0,0,0.9), 0 0 ${Math.round(
                display * 6
              )}px rgba(255,194,77,0.18)`
            : undefined,
      }}
    >
      {/* Stars interactive zone */}
      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label="Liquid star rating"
        aria-valuemin={0}
        aria-valuemax={5}
        aria-valuenow={value}
        onPointerDown={(e) => {
          setDragging(true);
          e.currentTarget.setPointerCapture(e.pointerId);
          onChange(valueFromClientX(e.clientX));
        }}
        onPointerMove={(e) => {
          const v = valueFromClientX(e.clientX);
          setHoverVal(v);
          if (dragging) onChange(v);
        }}
        onPointerUp={() => {
          setDragging(false);
        }}
        onPointerLeave={() => {
          setHoverVal(null);
          setDragging(false);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") onChange(Math.min(5, value + 1));
          if (e.key === "ArrowLeft") onChange(Math.max(1, value - 1));
        }}
        className="flex cursor-pointer items-center gap-2 outline-none focus-visible:ring-1 focus-visible:ring-gold/50 rounded-full py-2"
      >
        {[1, 2, 3, 4, 5].map((star) => {
          const fill = Math.max(0, Math.min(1, display - (star - 1)));
          const clipId = `${uid}-star-${star}`;
          const isLit = fill > 0;
          return (
            <div
              key={star}
              className="relative h-8 w-8 transition-transform duration-300"
              style={{
                transform: isLit ? "scale(1.1)" : "scale(0.96)",
                transitionTimingFunction: "cubic-bezier(0.22, 1.5, 0.36, 1)",
                filter: isLit ? "drop-shadow(0 0 8px rgba(255,194,77,0.48))" : "none",
              }}
            >
              <svg viewBox="0 0 24 24" className="h-8 w-8 overflow-visible">
                <defs>
                  <clipPath id={clipId}>
                    <rect
                      x="0"
                      y={24 * (1 - fill)}
                      width="24"
                      height={24 * fill}
                      className="transition-all duration-300"
                      style={{ transitionTimingFunction: "cubic-bezier(0.22, 1.35, 0.36, 1)" }}
                    />
                  </clipPath>
                  <linearGradient id={`${clipId}-grad`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FFE18A" />
                    <stop offset="100%" stopColor="#FFA929" />
                  </linearGradient>
                </defs>
                <path
                  d={STAR_PATH}
                  fill="rgba(0,0,0,0.35)"
                  stroke={isLit ? "rgba(255,194,77,0.7)" : "rgba(255,255,255,0.26)"}
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
                <path
                  d={STAR_PATH}
                  fill={`url(#${clipId}-grad)`}
                  clipPath={`url(#${clipId})`}
                />
              </svg>
            </div>
          );
        })}
      </div>

      {/* Etched divider */}
      <div
        className="h-8 w-px shrink-0"
        style={{
          background:
            "linear-gradient(to bottom, transparent 0%, rgba(255,255,255,0.16) 50%, transparent 100%)",
        }}
      />

      {/* Numeric readout */}
      <div className="flex w-14 flex-col items-center justify-center text-center">
        <span
          className={cn(
            "text-xl font-semibold tabular-nums leading-none tracking-tight transition-colors duration-300",
            display > 0 ? "text-[#FFD370]" : "text-white/75"
          )}
        >
          {display.toFixed(1)}
        </span>
        <span className="mt-1 text-[10px] font-medium uppercase tracking-wider text-white/40">
          {value > 0 ? "Rated" : "Rating"}
        </span>
      </div>
    </div>
  );
}
