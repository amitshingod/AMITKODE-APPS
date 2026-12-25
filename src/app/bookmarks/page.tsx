"use client";

import React, { useMemo } from "react";
import { useStore } from "@/components/providers/StoreProvider";
import { AppCard } from "@/components/apps/AppCard";
import { EmptyState } from "@/components/ui/EmptyState";

export default function BookmarksPage() {
  const { apps, bookmarks } = useStore();

  const savedApps = useMemo(
    () => apps.filter((a) => bookmarks.includes(a.id)),
    [apps, bookmarks]
  );

  return (
    <div className="space-y-7 pb-10">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-mint">
          Library
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-white">
          Saved Bookmarks
        </h1>
        <p className="mt-1 text-sm text-white/50">
          {savedApps.length} saved app{savedApps.length === 1 ? "" : "s"}. You&apos;ll receive notifications when bookmarked apps ship new versions.
        </p>
      </div>

      {savedApps.length === 0 ? (
        <EmptyState
          title="No saved apps yet"
          description="Tap the bookmark button on any app card to save it here and track updates."
          actionLabel="Explore Apps"
          actionHref="/discover"
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {savedApps.map((app) => (
            <AppCard key={app.id} app={app} />
          ))}
        </div>
      )}
    </div>
  );
}
