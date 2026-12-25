"use client";

import React, { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Grid2X2, List, Sparkles, Star, Flame, Clock } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { AppCard } from "@/components/apps/AppCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { SkeletonCard } from "@/components/ui/SkeletonCard";
import { APP_CATEGORIES } from "@/lib/constants";
import { cn } from "@/lib/utils";

type SortKey = "trending" | "new" | "rating" | "featured";

function DiscoverContent() {
  const searchParams = useSearchParams();
  const initialSort = (searchParams.get("sort") as SortKey) || "trending";
  const initialCat = searchParams.get("category") || "All";

  const { apps, loading } = useStore();
  const [category, setCategory] = useState(initialCat);
  const [sort, setSort] = useState<SortKey>(initialSort);
  const [layout, setLayout] = useState<"grid" | "list">("grid");

  const filtered = useMemo(() => {
    let list = category === "All" ? [...apps] : apps.filter((a) => a.category === category);
    if (sort === "featured") {
      list = list.filter((a) => a.is_featured);
    } else if (sort === "rating") {
      list.sort((a, b) => b.rating_avg - a.rating_avg);
    } else if (sort === "new") {
      list.sort(
        (a, b) =>
          new Date(b.published_at ?? b.created_at).getTime() -
          new Date(a.published_at ?? a.created_at).getTime()
      );
    } else {
      list.sort((a, b) => b.downloads_count - a.downloads_count);
    }
    return list;
  }, [apps, category, sort]);

  const sortOptions: { key: SortKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { key: "trending", label: "Trending", icon: Flame },
    { key: "new", label: "Newest", icon: Clock },
    { key: "rating", label: "Top Rated", icon: Star },
    { key: "featured", label: "Featured", icon: Sparkles },
  ];

  return (
    <div className="space-y-7 pb-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-mint">
            Catalog
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-white">
            Discover & Categories
          </h1>
          <p className="mt-1 text-sm text-white/50">
            Browse {filtered.length} approved community apps
            {category !== "All" ? ` in ${category}` : ""}.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="glass-pill inline-flex rounded-full p-1">
            <button
              type="button"
              onClick={() => setLayout("grid")}
              aria-label="Grid view"
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-full transition-colors",
                layout === "grid" ? "bg-white/15 text-white" : "text-white/45 hover:text-white"
              )}
            >
              <Grid2X2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setLayout("list")}
              aria-label="List view"
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-full transition-colors",
                layout === "list" ? "bg-white/15 text-white" : "text-white/45 hover:text-white"
              )}
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Sort tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {sortOptions.map((opt) => {
          const Icon = opt.icon;
          const active = sort === opt.key;
          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => setSort(opt.key)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-medium transition-all duration-200 active:scale-95",
                active
                  ? "border-white/25 bg-white/[0.12] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]"
                  : "border-white/10 bg-white/[0.03] text-white/55 hover:border-white/20 hover:text-white"
              )}
            >
              <Icon className={cn("h-3.5 w-3.5", active && "text-mint")} />
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>

      {/* Categories strip */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {APP_CATEGORIES.map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={cn(
                "shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all active:scale-95",
                active
                  ? "border-mint/50 bg-mint/15 text-mint"
                  : "border-white/10 bg-white/[0.03] text-white/55 hover:border-white/20 hover:text-white"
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
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No apps in this filter yet"
          description="Try selecting another category or be the first developer to publish an app here."
          actionLabel="Reset filters"
          onAction={() => {
            setCategory("All");
            setSort("trending");
          }}
        />
      ) : (
        <div
          className={cn(
            layout === "grid"
              ? "grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
              : "flex flex-col gap-3"
          )}
        >
          {filtered.map((app) => (
            <AppCard key={app.id} app={app} layout={layout} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function DiscoverPage() {
  return (
    <Suspense
      fallback={
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 py-8">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      }
    >
      <DiscoverContent />
    </Suspense>
  );
}
