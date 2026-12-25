import React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
  className?: string;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "glass-card flex flex-col items-center justify-center rounded-3xl px-6 py-14 text-center",
        className
      )}
    >
      {/* Minimal smoked-glass geometric SVG illustration */}
      <svg
        viewBox="0 0 120 120"
        className="mb-5 h-24 w-24 text-mint/70"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="esGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#2EE59D" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#2EE59D" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="60" cy="60" r="52" fill="url(#esGlow)" />
        <rect
          x="26"
          y="30"
          width="68"
          height="60"
          rx="16"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="1.6"
        />
        <rect
          x="36"
          y="42"
          width="48"
          height="10"
          rx="5"
          fill="rgba(255,255,255,0.08)"
          stroke="rgba(255,255,255,0.16)"
          strokeWidth="1"
        />
        <rect x="36" y="60" width="22" height="18" rx="6" fill="rgba(46,229,157,0.16)" stroke="#2EE59D" strokeOpacity="0.55" strokeWidth="1.4" />
        <rect x="64" y="60" width="20" height="8" rx="4" fill="rgba(255,255,255,0.1)" />
        <rect x="64" y="72" width="14" height="6" rx="3" fill="rgba(255,255,255,0.06)" />
        <circle cx="94" cy="30" r="6" fill="#050505" stroke="#2EE59D" strokeWidth="1.6" />
      </svg>

      <h3 className="text-lg font-semibold tracking-tight text-white">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm text-white/50">{description}</p>

      {actionLabel && actionHref && (
        <Link href={actionHref} className="btn-mint mt-6">
          {actionLabel}
        </Link>
      )}
      {actionLabel && !actionHref && onAction && (
        <button type="button" onClick={onAction} className="btn-mint mt-6">
          {actionLabel}
        </button>
      )}
    </div>
  );
}
