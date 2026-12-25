"use client";

import React from "react";
import Link from "next/link";
import { Download, Star, Sparkles } from "lucide-react";
import type { StoreApp } from "@/lib/types";
import { cn, formatBytes, formatNumber } from "@/lib/utils";
import { MagneticSave } from "@/components/interactions/MagneticSave";
import { useStore } from "@/components/providers/StoreProvider";

interface AppCardProps {
  app: StoreApp;
  layout?: "grid" | "list";
  showStatus?: boolean;
}

export function AppCard({ app, layout = "grid", showStatus = false }: AppCardProps) {
  const { bookmarks, toggleBookmark } = useStore();
  const isSaved = bookmarks.includes(app.id);

  const fallbackLetter = app.name.charAt(0).toUpperCase();

  return (
    <Link
      href={`/apps/${app.slug}`}
      className={cn(
        "glass-card-hover group relative flex overflow-hidden rounded-3xl p-4",
        layout === "list" ? "flex-row items-center gap-4" : "flex-col justify-between gap-4"
      )}
    >
      {/* Subtle accent halo */}
      <div
        className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full opacity-0 blur-3xl transition-opacity duration-500 group-hover:opacity-25"
        style={{ backgroundColor: app.accent_color || "#2EE59D" }}
      />

      <div className={cn("flex min-w-0 gap-3.5", layout === "list" ? "flex-1 items-center" : "items-start")}>
        {/* App Icon */}
        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-[18px] border border-white/12 bg-surface-elevated shadow-[0_8px_24px_-8px_rgba(0,0,0,0.9)]">
          {app.icon_url ? (
            <img
              src={app.icon_url}
              alt={`${app.name} icon`}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div
              className="flex h-full w-full items-center justify-center text-lg font-semibold"
              style={{
                background: `radial-gradient(circle at top, ${app.accent_color}33, #0b0d10)`,
                color: app.accent_color,
              }}
            >
              {fallbackLetter}
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h3 className="truncate text-[15px] font-semibold tracking-tight text-white group-hover:text-mint transition-colors">
              {app.name}
            </h3>
            {app.is_featured && (
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-gold" aria-label="Featured" />
            )}
          </div>
          <p className="mt-0.5 line-clamp-1 text-xs text-white/50">
            {app.developer_name} · {app.category}
          </p>
          <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-snug text-white/65">
            {app.tagline}
          </p>
        </div>

        <div className="shrink-0">
          <MagneticSave
            saved={isSaved}
            onToggle={() => toggleBookmark(app.id)}
            compact
          />
        </div>
      </div>

      {/* Bottom metrics bar */}
      <div
        className={cn(
          "flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3 text-xs text-white/55",
          layout === "list" && "hidden border-t-0 pt-0 sm:flex sm:flex-col sm:items-end"
        )}
      >
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1 font-medium text-white/85">
            <Star className="h-3.5 w-3.5 fill-gold text-gold" />
            <span className="tabular-nums">{app.rating_avg > 0 ? app.rating_avg.toFixed(1) : "New"}</span>
          </span>
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Download className="h-3.5 w-3.5 text-mint/80" />
            {formatNumber(app.downloads_count)}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {showStatus && (
            <span
              className={cn(
                "rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                app.status === "approved" && "border-mint/30 bg-mint/10 text-mint",
                app.status === "pending" && "border-gold/30 bg-gold/10 text-gold",
                app.status === "rejected" && "border-danger/30 bg-danger/10 text-[#FFA6B3]"
              )}
            >
              {app.status}
            </span>
          )}
          {app.is_demo && (
            <span className="rounded-full border border-white/12 bg-white/[0.05] px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-white/45">
              Demo
            </span>
          )}
          <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10.5px] tabular-nums text-white/60">
            v{app.current_version}
          </span>
          {app.apk_size_bytes > 0 && layout === "grid" && (
            <span className="hidden text-[10.5px] tabular-nums text-white/40 sm:inline">
              {formatBytes(app.apk_size_bytes)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
