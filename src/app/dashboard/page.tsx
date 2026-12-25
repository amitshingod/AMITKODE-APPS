"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Bug,
  CheckCircle2,
  Download,
  Edit3,
  MessageSquare,
  Package,
  Plus,
  Star,
  Trash2,
  Upload,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { SplitConfirm } from "@/components/interactions/SplitConfirm";
import { EmptyState } from "@/components/ui/EmptyState";
import type { StoreApp } from "@/lib/types";
import { cn, formatNumber, isValidHttpsUrl, timeAgo } from "@/lib/utils";

export default function DashboardPage() {
  const {
    profile,
    allApps,
    reviews,
    bugs,
    updateApp,
    deleteApp,
    publishNewVersion,
    updateBugStatus,
  } = useStore();

  const [editingApp, setEditingApp] = useState<StoreApp | null>(null);
  const [editTagline, setEditTagline] = useState("");
  const [editChangelog, setEditChangelog] = useState("");

  const [releaseApp, setReleaseApp] = useState<StoreApp | null>(null);
  const [newVer, setNewVer] = useState("");
  const [newNotes, setNewNotes] = useState("");
  const [newApkUrl, setNewApkUrl] = useState("");
  const [newSizeMb, setNewSizeMb] = useState("");
  const [verErr, setVerErr] = useState<string | null>(null);

  const [tab, setTab] = useState<"apps" | "bugs" | "reviews">("apps");

  const myApps = useMemo(() => {
    if (!profile) return [];
    return allApps.filter((a) => a.owner_id === profile.id);
  }, [allApps, profile]);

  const myAppIds = useMemo(() => new Set(myApps.map((a) => a.id)), [myApps]);
  const myBugs = useMemo(() => bugs.filter((b) => myAppIds.has(b.app_id)), [bugs, myAppIds]);
  const myReviews = useMemo(() => reviews.filter((r) => myAppIds.has(r.app_id)), [reviews, myAppIds]);

  const totalDownloads = useMemo(
    () => myApps.reduce((acc, a) => acc + a.downloads_count, 0),
    [myApps]
  );
  const openBugsCount = myBugs.filter((b) => b.status === "open").length;
  const avgRating = useMemo(() => {
    const rated = myApps.filter((a) => a.rating_avg > 0);
    if (!rated.length) return 0;
    return rated.reduce((s, a) => s + a.rating_avg, 0) / rated.length;
  }, [myApps]);

  if (!profile) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <EmptyState
          title="Developer Dashboard"
          description="Sign in with Google to track downloads, publish updates, read reviews, and resolve bug reports."
          actionLabel="Sign in with Google"
          actionHref="/login"
        />
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-mint">
            Developer Console
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-white">
            Welcome, {profile.display_name}
          </h1>
          <p className="mt-1 text-sm text-white/50">
            Manage real Firestore releases, reviews, and bug reports.
          </p>
        </div>
        <Link href="/publish" className="btn-mint h-11 shrink-0">
          <Plus className="h-4 w-4" />
          <span>Publish New App</span>
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="glass-card rounded-3xl p-5">
          <Package className="h-5 w-5 text-sky" />
          <div className="mt-3 text-2xl font-semibold tabular-nums text-white">{myApps.length}</div>
          <div className="text-xs text-white/45">My Apps</div>
        </div>
        <div className="glass-card rounded-3xl p-5">
          <Download className="h-5 w-5 text-mint" />
          <div className="mt-3 text-2xl font-semibold tabular-nums text-white">
            {formatNumber(totalDownloads)}
          </div>
          <div className="text-xs text-white/45">Verified Downloads</div>
        </div>
        <div className="glass-card rounded-3xl p-5">
          <Star className="h-5 w-5 text-gold" />
          <div className="mt-3 text-2xl font-semibold tabular-nums text-white">
            {avgRating > 0 ? avgRating.toFixed(1) : "—"}
          </div>
          <div className="text-xs text-white/45">Avg Rating</div>
        </div>
        <div className="glass-card rounded-3xl p-5">
          <Bug className="h-5 w-5 text-[#FF9AAB]" />
          <div className="mt-3 text-2xl font-semibold tabular-nums text-white">{openBugsCount}</div>
          <div className="text-xs text-white/45">Open Bugs</div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: "apps" as const, label: `My Apps (${myApps.length})` },
          { id: "bugs" as const, label: `Bug Reports (${myBugs.length})` },
          { id: "reviews" as const, label: `Reviews (${myReviews.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={cn(
              "rounded-full border px-4 py-2 text-xs font-medium transition-all",
              tab === t.id
                ? "border-mint/45 bg-mint/15 text-mint"
                : "border-white/10 bg-white/[0.04] text-white/55 hover:text-white"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "apps" && (
        <div className="space-y-4">
          {myApps.length === 0 ? (
            <EmptyState
              title="No apps published yet"
              description="Submit your first real Android app to see it here."
              actionLabel="Publish App"
              actionHref="/publish"
            />
          ) : (
            myApps.map((app) => (
              <div
                key={app.id}
                className="glass-card flex flex-col gap-5 rounded-3xl p-5 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="flex items-start gap-4">
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-white/15 bg-black flex items-center justify-center">
                    {app.icon_url ? (
                      <img src={app.icon_url} alt={app.name} className="h-full w-full object-cover" />
                    ) : (
                      <span className="text-lg font-semibold text-mint">{app.name.charAt(0)}</span>
                    )}
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/apps/${app.slug}`} className="text-base font-semibold text-white hover:text-mint">
                        {app.name}
                      </Link>
                      <span
                        className={cn(
                          "rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase",
                          app.status === "approved" && "border-mint/30 bg-mint/10 text-mint",
                          app.status === "pending" && "border-gold/30 bg-gold/10 text-gold",
                          app.status === "rejected" && "border-danger/30 bg-danger/10 text-[#FFA6B3]"
                        )}
                      >
                        {app.status}
                      </span>
                      <span className="text-xs tabular-nums text-white/45">v{app.current_version}</span>
                    </div>
                    <p className="text-xs text-white/55">{app.tagline}</p>
                    <div className="flex items-center gap-4 pt-1 text-xs text-white/45">
                      <span>{formatNumber(app.downloads_count)} downloads</span>
                      <span>{app.rating_avg > 0 ? `${app.rating_avg.toFixed(1)} stars` : "No ratings"}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingApp(app);
                      setEditTagline(app.tagline);
                      setEditChangelog(app.changelog);
                    }}
                    className="btn-glass h-10 px-4 text-xs"
                  >
                    <Edit3 className="h-3.5 w-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setReleaseApp(app);
                      setNewVer("");
                      setNewNotes("");
                      setNewApkUrl(app.apk_url || "");
                      setNewSizeMb(app.apk_size_bytes ? String((app.apk_size_bytes / (1024 * 1024)).toFixed(1)) : "");
                      setVerErr(null);
                    }}
                    className="btn-glass h-10 px-4 text-xs border-mint/25 text-mint"
                  >
                    <Upload className="h-3.5 w-3.5" /> New Version
                  </button>
                  <SplitConfirm
                    label="Delete"
                    confirmLabel="Delete"
                    doneLabel="Deleted"
                    variant="danger"
                    icon={<Trash2 className="h-3.5 w-3.5" />}
                    onConfirm={async () => {
                      await deleteApp(app.id);
                    }}
                    className="w-[170px] h-10 [&>button]:h-10 [&_div]:h-10"
                  />
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "bugs" && (
        <div className="space-y-3">
          {myBugs.length === 0 ? (
            <EmptyState
              title="Zero bug reports"
              description="Testers haven't reported any bugs against your apps yet."
            />
          ) : (
            myBugs.map((bug) => (
              <div key={bug.id} className="glass-card rounded-3xl p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          "rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase",
                          bug.status === "fixed"
                            ? "border-mint/35 bg-mint/12 text-mint"
                            : "border-danger/35 bg-danger/12 text-[#FF9AAB]"
                        )}
                      >
                        {bug.status}
                      </span>
                      <span className="text-xs font-medium text-white/55">
                        {bug.app_name || "App"} · {bug.severity} · v{bug.app_version}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-sm font-semibold text-white">{bug.title}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateBugStatus(
                        bug.id,
                        bug.status === "fixed" ? "open" : "fixed",
                        bug.status === "fixed" ? undefined : "Fixed in latest release."
                      )
                    }
                    className={bug.status === "fixed" ? "btn-glass h-9 px-3.5 text-xs" : "btn-mint h-9 px-3.5 text-xs"}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>{bug.status === "fixed" ? "Reopen" : "Mark Fixed"}</span>
                  </button>
                </div>
                <p className="text-xs leading-relaxed text-white/65">{bug.description}</p>
                <div className="text-[11px] text-white/40">
                  Reported by {bug.reporter_name} · {bug.device_info} · {timeAgo(bug.created_at)}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "reviews" && (
        <div className="space-y-3">
          {myReviews.length === 0 ? (
            <EmptyState
              title="No reviews yet"
              description="Once users try your apps, their ratings and written feedback appear here."
            />
          ) : (
            myReviews.map((r) => (
              <div key={r.id} className="glass-card rounded-3xl p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-semibold text-white">
                    <MessageSquare className="h-4 w-4 text-mint" />
                    <span>{r.author_name}</span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs text-gold">
                    <Star className="h-3.5 w-3.5 fill-gold" /> {r.rating}.0
                  </span>
                </div>
                {r.title && <div className="text-sm font-medium text-white/90">{r.title}</div>}
                <p className="text-xs text-white/65">{r.body}</p>
              </div>
            ))
          )}
        </div>
      )}

      {editingApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-lg">
          <div className="glass-card w-full max-w-md rounded-3xl p-6 space-y-4">
            <h2 className="text-lg font-semibold text-white">Edit {editingApp.name}</h2>
            <label className="block space-y-1.5">
              <span className="text-xs text-white/55">Tagline</span>
              <input
                value={editTagline}
                onChange={(e) => setEditTagline(e.target.value)}
                className="glass-input"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs text-white/55">Changelog</span>
              <textarea
                rows={3}
                value={editChangelog}
                onChange={(e) => setEditChangelog(e.target.value)}
                className="glass-input resize-none"
              />
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingApp(null)} className="btn-glass">
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await updateApp(editingApp.id, {
                    tagline: editTagline,
                    changelog: editChangelog,
                  });
                  setEditingApp(null);
                }}
                className="btn-mint"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {releaseApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-lg">
          <div className="glass-card w-full max-w-md rounded-3xl p-6 space-y-4">
            <h2 className="text-lg font-semibold text-white">
              Release Update · {releaseApp.name}
            </h2>
            <label className="block space-y-1.5">
              <span className="text-xs text-white/55">New Version *</span>
              <input
                value={newVer}
                onChange={(e) => setNewVer(e.target.value)}
                placeholder="e.g. 1.1.0"
                className="glass-input tabular-nums"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs text-white/55">What&apos;s New</span>
              <textarea
                rows={3}
                value={newNotes}
                onChange={(e) => setNewNotes(e.target.value)}
                placeholder="Bug fixes, improvements..."
                className="glass-input resize-none"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs text-white/55">Updated APK HTTPS URL</span>
              <input
                type="url"
                value={newApkUrl}
                onChange={(e) => setNewApkUrl(e.target.value)}
                placeholder="https://github.com/you/app/releases/download/v1.1/app.apk"
                className="glass-input text-xs"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs text-white/55">Size (MB)</span>
              <input
                type="number"
                step="0.1"
                value={newSizeMb}
                onChange={(e) => setNewSizeMb(e.target.value)}
                className="glass-input text-xs tabular-nums"
              />
            </label>
            {verErr && <p className="text-xs text-[#FF9AAB]">{verErr}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setReleaseApp(null)} className="btn-glass">
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!newVer.trim()) {
                    setVerErr("Enter a version number.");
                    return;
                  }
                  if (newApkUrl && !isValidHttpsUrl(newApkUrl)) {
                    setVerErr("Invalid APK URL.");
                    return;
                  }
                  const bytes = newSizeMb ? Math.round(parseFloat(newSizeMb) * 1024 * 1024) : 0;
                  await publishNewVersion(releaseApp.id, newVer, newNotes, newApkUrl, bytes);
                  setReleaseApp(null);
                }}
                className="btn-mint"
              >
                Publish v{newVer || "..."}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
