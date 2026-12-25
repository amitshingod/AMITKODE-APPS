"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Clock, Search, X } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { AppCard } from "@/components/apps/AppCard";
import { EmptyState } from "@/components/ui/EmptyState";

const RECENT_KEY = "amitkode_recent_searches";
const SUGGESTED = ["amoled", "offline", "ssh", "upi", "wallpaper", "open-source"];

export default function SearchPage() {
  const { apps } = useStore();
  const [query, setQuery] = useState("");
  const [recent, setRecent] = useState<string[]>([]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(RECENT_KEY);
      if (saved) setRecent(JSON.parse(saved));
    } catch {
      // ignore
    }
  }, []);

  const saveRecent = (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    const next = [clean, ...recent.filter((r) => r.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
    setRecent(next);
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return apps.slice(0, 6);
    return apps.filter((a) => {
      const hay = [
        a.name,
        a.tagline,
        a.description,
        a.category,
        a.developer_name,
        ...(a.tags || []),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [apps, query]);

  return (
    <div className="space-y-8 pb-8">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-mint">
          Live Search
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-white">
          Find your next favorite app
        </h1>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveRecent(query);
          }}
          className="relative mt-6"
        >
          <Search className="pointer-events-none absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-mint/80" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search apps, developers, categories, or tags..."
            autoFocus
            className="glass-input h-14 rounded-full pl-13 pr-12 text-base"
            style={{ paddingLeft: "3.25rem" }}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-4 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white/70 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </form>

        {/* Suggested tags */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {SUGGESTED.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => {
                setQuery(tag);
                saveRecent(tag);
              }}
              className="glass-pill rounded-full px-3 py-1 text-xs text-white/60 transition-colors hover:border-mint/40 hover:text-mint"
            >
              #{tag}
            </button>
          ))}
        </div>

        {/* Recent searches */}
        {recent.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs text-white/40">
            <Clock className="h-3.5 w-3.5" />
            {recent.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setQuery(r)}
                className="underline decoration-white/20 underline-offset-4 hover:text-white"
              >
                {r}
              </button>
            ))}
          </div>
        )}
      </div>

      <section className="space-y-4">
        <div className="flex items-center justify-between text-xs text-white/45">
          <span>
            {query.trim()
              ? `${results.length} matching result${results.length === 1 ? "" : "s"}`
              : "Popular picks"}
          </span>
        </div>

        {results.length === 0 ? (
          <EmptyState
            title={`No matches for "${query}"`}
            description="Try a shorter keyword, tag, or developer name."
            actionLabel="Clear Search"
            onAction={() => setQuery("")}
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {results.map((app) => (
              <AppCard key={app.id} app={app} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
