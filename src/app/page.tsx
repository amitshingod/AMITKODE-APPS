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
import { EmptyState } from "@/components/ui/EmptyState";
import { SkeletonCard } from "@/components/ui/SkeletonCard";
import { APP_CATEGORIES } from "@/lib/constants";
import { cn, formatNumber } from "@/lib/utils";

export default function HomePage() {
  const { apps, loading } = useStore();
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
              <span>100% Real · Live Community Store</span>
            </div>

            <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-5xl sm:leading-[1.08]">
              Discover indie Android apps built with craft.
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-white/60 sm:text-base">
              Real accounts, real Firestore database, real reviews, bug reports, and APK releases.
              Zero demo data — hosted completely free for ₹0.
            </p>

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

            <div className="flex flex-wrap items-center gap-6 pt-3 text-xs text-white/55">
              <div>
                <div className="text-lg font-semibold tabular-nums text-white">{apps.length}</div>
                <div>Live Apps</div>
              </div>
              <div className="h-7 w-px bg-white/10" />
              <div>
                <div className="text-lg font-semibold tabular-nums text-white">
                  {formatNumber(totalDownloads)}
                </div>
                <div>Verified Downloads</div>
              </div>
              <div className="h-7 w-px bg-white/10" />
              <div>
                <div className="text-lg font-semibold text-mint">₹0</div>
                <div>Hosting Cost</div>
              </div>
            </div>
          </div>

          {heroApp ? (
            <Link
              href={`/apps/${heroApp.slug}`}
              className="group glass-card-hover relative flex flex-col justify-between rounded-[26px] p-6 lg:col-span-5"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/30 bg-gold/10 px-2.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-gold">
                  <Sparkles className="h-3 w-3" />
                  <span>{heroApp.is_featured ? "Featured Pick" : "Latest Live App"}</span>
                </span>
                <span className="text-xs tabular-nums text-white/45">
                  v{heroApp.current_version}
                </span>
              </div>

              <div className="mt-5 flex items-center gap-4">
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-[20px] border border-white/15 bg-black shadow-lg flex items-center justify-center">
                  {heroApp.icon_url ? (
                    <img
                      src={heroApp.icon_url}
                      alt={heroApp.name}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <span className="text-2xl font-semibold" style={{ color: heroApp.accent_color }}>
                      {heroApp.name.charAt(0).toUpperCase()}
                    </span>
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
                    {heroApp.rating_avg > 0 ? heroApp.rating_avg.toFixed(1) : "New"}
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
          ) : (
            <div className="glass-card rounded-[26px] p-6 text-center space-y-3 lg:col-span-5">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-mint/30 bg-mint/10 text-mint">
                <Plus className="h-6 w-6" />
              </div>
              <h2 className="text-lg font-semibold text-white">Store is Live &amp; Ready</h2>
              <p className="text-xs leading-relaxed text-white/55">
                No demo apps here. Sign in with Google and publish the very first real Android app to the community catalog.
              </p>
              <Link href="/publish" className="btn-mint h-10 px-5 text-xs">
                Publish First App
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Catalog Section */}
      <section className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-mint">
              <Flame className="h-3.5 w-3.5" />
              <span>Community Catalog</span>
            </div>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-white">
              Approved real apps
            </h2>
          </div>
          <Link
            href="/discover"
            className="inline-flex items-center gap-1 text-sm font-medium text-white/60 hover:text-mint transition-colors"
          >
            View all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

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
            {Array.from({ length: 3 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : filteredApps.length === 0 ? (
          <EmptyState
            title="No apps published yet"
            description="All demo data has been removed. Publish your first real Android app to populate the live store."
            actionLabel="Publish App"
            actionHref="/publish"
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredApps.map((app) => (
              <AppCard key={app.id} app={app} />
            ))}
          </div>
        )}
      </section>

      {topRated.length > 0 && (
        <section className="space-y-5">
          <div className="flex items-end justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-gold">
                <Star className="h-3.5 w-3.5 fill-gold" />
                <span>Top Rated</span>
              </div>
              <h2 className="mt-1 text-2xl font-semibold tracking-tight text-white">
                Highest-rated by real testers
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
      )}

      {newest.length > 0 && (
        <section className="space-y-5">
          <div className="flex items-end justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-sky">
                <TrendingUp className="h-3.5 w-3.5" />
                <span>Fresh Releases</span>
              </div>
              <h2 className="mt-1 text-2xl font-semibold tracking-tight text-white">
                Recently published &amp; updated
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
      )}

      <section className="glass-card relative overflow-hidden rounded-[30px] p-7 sm:p-10">
        <div className="pointer-events-none absolute -right-12 bottom-0 h-56 w-56 rounded-full bg-mint/15 blur-[80px]" />
        <div className="relative z-10 flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div className="space-y-2">
            <h2 className="text-2xl font-semibold tracking-tight text-white">
              Built an Android app? Ship it live right now.
            </h2>
            <p className="max-w-xl text-sm text-white/55">
              Sign in with Google, upload your app icon &amp; screenshots, attach your real GitHub Releases APK link, and get instant community reviews &amp; bug reports.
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
