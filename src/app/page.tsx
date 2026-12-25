"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Download,
  Flame,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  TrendingUp,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { AppCard } from "@/components/apps/AppCard";
import { SkeletonCard } from "@/components/ui/SkeletonCard";
import { APP_CATEGORIES } from "@/lib/constants";
import { cn, formatNumber } from "@/lib/utils";

export default function HomePage() {
  const { apps, loading, isSupabaseLive } = useStore();
  const [selectedCategory, setSelectedCategory] = useState<string>("All");

  const featured = useMemo(() => apps.filter((a) => a.is_featured), [apps]);
  const heroApp = featured[0] ?? apps[0];

  const trending = useMemo(
    () => [...apps].sort((a, b) => b.downloads_count - a.downloads_count).slice(0, 6),
    [apps]
  );

  const topRated = useMemo(
    () => [...apps].sort((a, b) => b.rating_avg - a.rating_avg).slice(0, 3),
    [apps]
  );

  const newest = useMemo(
    () =>
      [...apps]
        .sort(
          (a, b) =>
            new Date(b.published_at ?? b.created_at).getTime() -
            new Date(a.published_at ?? a.created_at).getTime()
        )
        .slice(0, 6),
    [apps]
  );

  const filteredApps = useMemo(() => {
    if (selectedCategory === "All") return trending;
    return apps.filter((a) => a.category === selectedCategory);
  }, [apps, selectedCategory, trending]);

  const totalDownloads = useMemo(
    () => apps.reduce((sum, a) => sum + a.downloads_count, 0),
    [apps]
  );

  return (
    <div className="space-y-12 pb-6">
      {/* Honest preview mode notice when Supabase env keys are absent */}
      {!isSupabaseLive && (
        <div className="glass-pill flex flex-wrap items-center justify-between gap-3 rounded-2xl border-gold/25 bg-gold/[0.06] px-4 py-2.5 text-xs text-white/80">
          <span className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-gold animate-pulse" />
            <span>
              <strong>Demo Preview Mode:</strong> Viewing 10 realistic sample apps stored locally. Connect Supabase env keys to launch live for ₹0.
            </span>
          </span>
          <Link href="/about" className="font-semibold text-mint hover:underline">
            Setup Guide
          </Link>
        </div>
      )}

      {/* Hero Spotlight */}
      <section className="relative overflow-hidden rounded-[32px] border border-white/10 bg-[#07080b] p-6 sm:p-10 shadow-glass">
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full opacity-20 blur-[90px]"
          style={{ backgroundColor: heroApp?.accent_color || "#2EE59D" }}
        />
        <div className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-mint/15 blur-[90px]" />

        <div className="relative z-10 grid items-center gap-8 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-mint/30 bg-mint/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-mint">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>100% Free · Community Curated</span>
            </div>

            <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-5xl sm:leading-[1.08]">
              Discover indie Android apps built with craft.
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-white/60 sm:text-base">
              Test community APKs, leave liquid star reviews, report bugs straight to creators,
              and publish your own apps for ₹0 — hosted on free open-source tiers.
            </p>

            {/* Quick search trigger + CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link href="/discover" className="btn-mint h-11 px-6">
                <span>Explore Store</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/publish" className="btn-glass h-11 px-6">
                <Plus className="h-4 w-4" />
                <span>Publish App</span>
              </Link>
              <Link
                href="/search"
                className="glass-pill inline-flex h-11 items-center gap-2 rounded-full px-4 text-sm text-white/60 transition-colors hover:border-white/25 hover:text-white"
              >
                <Search className="h-4 w-4" />
                <span>Quick search...</span>
              </Link>
            </div>

            {/* Live stats strip */}
            <div className="flex flex-wrap items-center gap-6 pt-3 text-xs text-white/55">
              <div>
                <div className="text-lg font-semibold tabular-nums text-white">{apps.length}</div>
                <div>Published Apps</div>
              </div>
              <div className="h-7 w-px bg-white/10" />
              <div>
                <div className="text-lg font-semibold tabular-nums text-white">
                  {formatNumber(totalDownloads)}
                </div>
                <div>Total Downloads</div>
              </div>
              <div className="h-7 w-px bg-white/10" />
              <div>
                <div className="text-lg font-semibold text-mint">₹0</div>
                <div>Hosting Cost</div>
              </div>
            </div>
          </div>

          {/* Featured spotlight card */}
          {heroApp && (
            <Link
              href={`/apps/${heroApp.slug}`}
              className="group glass-card-hover relative flex flex-col justify-between rounded-[26px] p-6 lg:col-span-5"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/30 bg-gold/10 px-2.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-gold">
                  <Sparkles className="h-3 w-3" />
                  <span>Featured Pick</span>
                </span>
                <span className="text-xs tabular-nums text-white/45">
                  v{heroApp.current_version}
                </span>
              </div>

              <div className="mt-5 flex items-center gap-4">
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-[20px] border border-white/15 bg-black shadow-lg">
                  {heroApp.icon_url && (
                    <img
                      src={heroApp.icon_url}
                      alt={heroApp.name}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  )}
                </div>
                <div className="min-w-0">
                  <h2 className="truncate text-xl font-semibold text-white group-hover:text-mint transition-colors">
                    {heroApp.name}
                  </h2>
                  <p className="text-xs text-white/50">
                    by {heroApp.developer_name} · {heroApp.category}
                  </p>
                </div>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-white/70">
                {heroApp.tagline}
              </p>

              <div className="mt-5 flex items-center justify-between border-t border-white/[0.08] pt-4 text-xs text-white/60">
                <div className="flex items-center gap-3.5">
                  <span className="inline-flex items-center gap-1 font-semibold text-white">
                    <Star className="h-3.5 w-3.5 fill-gold text-gold" />
                    {heroApp.rating_avg.toFixed(1)}
                  </span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Download className="h-3.5 w-3.5 text-mint" />
                    {formatNumber(heroApp.downloads_count)}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 font-semibold text-mint">
                  View App <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </Link>
          )}
        </div>
      </section>

      {/* Category Pills + Filtered Trending Grid */}
      <section className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-mint">
              <Flame className="h-3.5 w-3.5" />
              <span>Trending Now</span>
            </div>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-white">
              Popular across the community
            </h2>
          </div>
          <Link
            href="/discover"
            className="inline-flex items-center gap-1 text-sm font-medium text-white/60 hover:text-mint transition-colors"
          >
            View all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Category scrollable glass pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {APP_CATEGORIES.slice(0, 8).map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={cn(
                  "shrink-0 rounded-full border px-4 py-1.5 text-xs font-medium transition-all duration-200 active:scale-95",
                  active
                    ? "border-mint/50 bg-mint/15 text-mint shadow-[0_0_20px_-6px_rgba(46,229,157,0.45)]"
                    : "border-white/10 bg-white/[0.04] text-white/60 hover:border-white/20 hover:text-white"
                )}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredApps.map((app) => (
              <AppCard key={app.id} app={app} />
            ))}
          </div>
        )}
      </section>

      {/* Top Rated */}
      <section className="space-y-5">
        <div className="flex items-end justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-gold">
              <Star className="h-3.5 w-3.5 fill-gold" />
              <span>Top Rated</span>
            </div>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-white">
              Highest-rated by testers
            </h2>
          </div>
          <Link href="/discover?sort=rating" className="text-sm text-white/60 hover:text-mint transition-colors">
            See more
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {topRated.map((app) => (
            <AppCard key={app.id} app={app} />
          ))}
        </div>
      </section>

      {/* Newly Published */}
      <section className="space-y-5">
        <div className="flex items-end justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-sky">
              <TrendingUp className="h-3.5 w-3.5" />
              <span>Fresh Releases</span>
            </div>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-white">
              Recently published & updated
            </h2>
          </div>
          <Link href="/discover?sort=new" className="text-sm text-white/60 hover:text-mint transition-colors">
            Browse newest
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {newest.map((app) => (
            <AppCard key={app.id} app={app} />
          ))}
        </div>
      </section>

      {/* Developer Publish CTA */}
      <section className="glass-card relative overflow-hidden rounded-[30px] p-7 sm:p-10">
        <div className="pointer-events-none absolute -right-12 bottom-0 h-56 w-56 rounded-full bg-mint/15 blur-[80px]" />
        <div className="relative z-10 flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div className="space-y-2">
            <h2 className="text-2xl font-semibold tracking-tight text-white">
              Built an Android app? Ship it here for free.
            </h2>
            <p className="max-w-xl text-sm text-white/55">
              Upload APKs up to 50 MB directly to Supabase Storage (or link GitHub Releases for larger builds).
              Get real reviews, bug reports, and version notifications with zero fees.
            </p>
          </div>
          <Link href="/publish" className="btn-mint h-11 shrink-0 px-6">
            <Plus className="h-4 w-4" />
            <span>Submit Your App</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
