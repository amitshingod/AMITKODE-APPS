"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bug,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  History,
  Share2,
  ShieldCheck,
  Smartphone,
  Star,
  ThumbsUp,
  X,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { LiveDownload } from "@/components/interactions/LiveDownload";
import { MagneticSave } from "@/components/interactions/MagneticSave";
import { LiquidRating } from "@/components/interactions/LiquidRating";
import { ReactionDock } from "@/components/interactions/ReactionDock";
import { SplitConfirm } from "@/components/interactions/SplitConfirm";
import { EmptyState } from "@/components/ui/EmptyState";
import type { BugSeverity, ReactionType } from "@/lib/types";
import {
  buildDemoManifestBlob,
  cn,
  formatBytes,
  formatNumber,
  timeAgo,
} from "@/lib/utils";

export function AppDetailClient({ slug }: { slug: string }) {
  const {
    getAppBySlug,
    bookmarks,
    toggleBookmark,
    recordDownload,
    getAppReviews,
    submitReview,
    toggleReaction,
    toggleHelpful,
    submitBugReport,
    profile,
    pushIsland,
    updateIsland,
  } = useStore();

  const app = getAppBySlug(slug);
  const reviews = useMemo(() => (app ? getAppReviews(app.id) : []), [app, getAppReviews]);

  const [shotIdx, setShotIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewBody, setReviewBody] = useState("");
  const [reviewErr, setReviewErr] = useState<string | null>(null);

  const [bugOpen, setBugOpen] = useState(false);
  const [bugTitle, setBugTitle] = useState("");
  const [bugDesc, setBugDesc] = useState("");
  const [bugDevice, setBugDevice] = useState("");
  const [bugSeverity, setBugSeverity] = useState<BugSeverity>("medium");
  const [bugErr, setBugErr] = useState<string | null>(null);

  if (!app) {
    return (
      <div className="py-10">
        <EmptyState
          title="App not found"
          description="This listing may have been removed or is still awaiting admin approval."
          actionLabel="Back to Discover"
          actionHref="/discover"
        />
      </div>
    );
  }

  const isSaved = bookmarks.includes(app.id);
  const shots = app.screenshots ?? [];

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: app.name,
          text: `${app.name} — ${app.tagline}`,
          url,
        });
        return;
      } catch {
        // user cancelled or unsupported
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      pushIsland({ title: "Link Copied", subtitle: app.name, tone: "mint", durationMs: 2400 });
    } catch {
      pushIsland({ title: "Copy URL from address bar", tone: "neutral", durationMs: 2400 });
    }
  };

  const handleStartDownload = async (
    onProgress: (pct: number, speedMbps: number) => void
  ): Promise<{ mode: "streamed" | "external" | "demo"; savedLabel?: string }> => {
    const islandId = pushIsland({
      title: `Downloading ${app.name}`,
      subtitle: `v${app.current_version}`,
      tone: "mint",
      kind: "download",
      progress: 0,
      durationMs: 0,
    });

    await recordDownload(app.id);

    // 1. Direct APK URL from Supabase Storage -> real ReadableStream byte progress!
    if (app.apk_url && !app.is_demo) {
      try {
        const start = performance.now();
        const res = await fetch(app.apk_url);
        if (!res.ok || !res.body) throw new Error("Stream unavailable");

        const total = Number(res.headers.get("content-length") || app.apk_size_bytes || 0);
        const reader = res.body.getReader();
        const chunks: Uint8Array[] = [];
        let loaded = 0;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            chunks.push(value);
            loaded += value.length;
            const elapsedSec = Math.max(0.1, (performance.now() - start) / 1000);
            const speed = loaded / (1024 * 1024) / elapsedSec;
            const pct = total > 0 ? Math.min(99, (loaded / total) * 100) : 50;
            onProgress(pct, speed);
            updateIsland(islandId, {
              progress: pct,
              subtitle: `${speed.toFixed(1)} MB/s · ${formatBytes(loaded)}`,
            });
          }
        }

        const blob = new Blob(chunks as BlobPart[], { type: "application/vnd.android.package-archive" });
        const href = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = href;
        a.download = `${app.slug}-v${app.current_version}.apk`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(href), 5000);

        onProgress(100, 0);
        updateIsland(islandId, {
          title: `Saved ${app.name}`,
          subtitle: formatBytes(loaded),
          progress: 100,
          durationMs: 3200,
        });
        return { mode: "streamed", savedLabel: `Saved, ${formatBytes(loaded)}` };
      } catch {
        // CORS or stream unavailable -> honest direct link fallback
        window.open(app.apk_url, "_blank", "noopener,noreferrer");
        updateIsland(islandId, {
          title: `Opened ${app.name} APK`,
          subtitle: "Direct browser download",
          progress: undefined,
          durationMs: 3000,
        });
        return { mode: "external" };
      }
    }

    // 2. External HTTPS APK URL (e.g. GitHub Releases for >50MB APKs)
    if (app.external_apk_url) {
      window.open(app.external_apk_url, "_blank", "noopener,noreferrer");
      updateIsland(islandId, {
        title: "Opened External Release",
        subtitle: app.name,
        progress: undefined,
        durationMs: 3000,
      });
      return { mode: "external" };
    }

    // 3. Honest Demo Manifest file download (no fake APK binaries, no fake network speeds)
    const blob = buildDemoManifestBlob(app);
    onProgress(100, 0);
    const href = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = href;
    a.download = `${app.slug}-v${app.current_version}-DEMO-INFO.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(href), 4000);

    updateIsland(islandId, {
      title: `${app.name} Demo Info Saved`,
      subtitle: "Text manifest (no demo APK)",
      progress: 100,
      durationMs: 3200,
    });
    return { mode: "demo", savedLabel: "Demo Info Saved" };
  };

  const handleReviewSubmit = async () => {
    setReviewErr(null);
    if (!profile) {
      setReviewErr("Please sign in first to submit a review.");
      throw new Error("auth");
    }
    if (reviewBody.trim().length < 3) {
      setReviewErr("Write at least a few words about your experience.");
      throw new Error("validation");
    }
    const res = await submitReview(app.id, reviewRating, reviewTitle, reviewBody);
    if (!res.ok) {
      setReviewErr(res.error || "Could not post review.");
      throw new Error("failed");
    }
    setReviewTitle("");
    setReviewBody("");
  };

  const handleBugSubmit = async () => {
    setBugErr(null);
    if (!profile) {
      setBugErr("Please sign in first to report a bug.");
      throw new Error("auth");
    }
    if (bugTitle.trim().length < 4 || bugDesc.trim().length < 10) {
      setBugErr("Provide a short title (4+ chars) and clear steps to reproduce (10+ chars).");
      throw new Error("validation");
    }
    const res = await submitBugReport({
      app_id: app.id,
      title: bugTitle,
      description: bugDesc,
      device_info: bugDevice,
      app_version: app.current_version,
      severity: bugSeverity,
    });
    if (!res.ok) {
      setBugErr(res.error || "Could not submit bug report.");
      throw new Error("failed");
    }
    setBugTitle("");
    setBugDesc("");
    setBugDevice("");
    setTimeout(() => setBugOpen(false), 1200);
  };

  return (
    <div className="space-y-8 pb-10">
      {/* Back link */}
      <Link
        href="/discover"
        className="inline-flex items-center gap-1.5 text-sm text-white/55 hover:text-white transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Discover</span>
      </Link>

      {/* Hero Header Card */}
      <section className="glass-card relative overflow-hidden rounded-[32px] p-6 sm:p-8">
        <div
          className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full opacity-20 blur-[85px]"
          style={{ backgroundColor: app.accent_color || "#2EE59D" }}
        />

        <div className="relative z-10 flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="h-24 w-24 shrink-0 overflow-hidden rounded-[26px] border border-white/15 bg-black shadow-2xl">
              {app.icon_url ? (
                <img src={app.icon_url} alt={app.name} className="h-full w-full object-cover" />
              ) : (
                <div
                  className="flex h-full w-full items-center justify-center text-3xl font-semibold"
                  style={{ color: app.accent_color }}
                >
                  {app.name.charAt(0)}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-3xl font-semibold tracking-tight text-white">
                  {app.name}
                </h1>
                {app.is_demo && (
                  <span className="rounded-full border border-gold/30 bg-gold/10 px-2.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide text-gold">
                    Demo Listing
                  </span>
                )}
                {app.status !== "approved" && (
                  <span className="rounded-full border border-danger/30 bg-danger/10 px-2.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide text-[#FFA6B3]">
                    {app.status}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-sm text-white/60">
                <span className="inline-flex items-center gap-1 font-medium text-mint">
                  <ShieldCheck className="h-4 w-4" />
                  {app.developer_name}
                </span>
                <span>·</span>
                <span>{app.category}</span>
                <span>·</span>
                <span className="tabular-nums">v{app.current_version}</span>
              </div>

              <p className="max-w-xl pt-1 text-sm text-white/70">{app.tagline}</p>
            </div>
          </div>

          {/* Utility buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            <MagneticSave saved={isSaved} onToggle={() => toggleBookmark(app.id)} />
            <button
              type="button"
              onClick={handleShare}
              aria-label="Share app"
              className="btn-glass h-[54px] px-4"
            >
              <Share2 className="h-4 w-4" />
              <span className="hidden sm:inline">Share</span>
            </button>
          </div>
        </div>

        {/* Download CTA + Metrics Grid */}
        <div className="relative z-10 mt-7 flex flex-col gap-6 border-t border-white/[0.08] pt-6 lg:flex-row lg:items-center lg:justify-between">
          <LiveDownload
            sizeBytes={app.apk_size_bytes}
            isDemo={app.is_demo && !app.apk_url && !app.external_apk_url}
            externalUrl={app.external_apk_url}
            onStartDownload={handleStartDownload}
          />

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-6">
            <div>
              <div className="flex items-center gap-1 text-lg font-semibold text-white">
                <Star className="h-4 w-4 fill-gold text-gold" />
                <span className="tabular-nums">{app.rating_avg > 0 ? app.rating_avg.toFixed(1) : "New"}</span>
              </div>
              <div className="text-[11px] text-white/45">{app.rating_count} ratings</div>
            </div>
            <div>
              <div className="flex items-center gap-1 text-lg font-semibold tabular-nums text-white">
                <Download className="h-4 w-4 text-mint" />
                {formatNumber(app.downloads_count)}
              </div>
              <div className="text-[11px] text-white/45">Downloads</div>
            </div>
            <div>
              <div className="flex items-center gap-1 text-lg font-semibold tabular-nums text-white">
                <Smartphone className="h-4 w-4 text-sky" />
                {app.min_android}+
              </div>
              <div className="text-[11px] text-white/45">Android Min</div>
            </div>
            <div>
              <div className="text-lg font-semibold tabular-nums text-white">
                {app.apk_size_bytes > 0 ? formatBytes(app.apk_size_bytes) : "Link"}
              </div>
              <div className="text-[11px] text-white/45">Package Size</div>
            </div>
          </div>
        </div>
      </section>

      {/* Screenshots Carousel */}
      {shots.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold tracking-tight text-white">Screenshots</h2>
            {shots.length > 1 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShotIdx((i) => (i - 1 + shots.length) % shots.length)}
                  aria-label="Previous screenshot"
                  className="glass-pill flex h-8 w-8 items-center justify-center rounded-full text-white/70 hover:text-white"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setShotIdx((i) => (i + 1) % shots.length)}
                  aria-label="Next screenshot"
                  className="glass-pill flex h-8 w-8 items-center justify-center rounded-full text-white/70 hover:text-white"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>

          <div className="flex gap-4 overflow-x-auto pb-2 no-scrollbar">
            {shots.map((src, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  setShotIdx(i);
                  setLightboxOpen(true);
                }}
                className={cn(
                  "shrink-0 overflow-hidden rounded-[26px] border transition-all duration-300",
                  i === shotIdx
                    ? "border-mint/50 shadow-[0_0_24px_-8px_rgba(46,229,157,0.4)]"
                    : "border-white/10 hover:border-white/25"
                )}
              >
                <img
                  src={src}
                  alt={`${app.name} screenshot ${i + 1}`}
                  className="h-[320px] w-auto object-cover"
                />
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Lightbox */}
      {lightboxOpen && shots[shotIdx] && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-6 backdrop-blur-xl"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Close preview"
            className="glass-pill absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-full text-white"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={shots[shotIdx]}
            alt={`${app.name} full preview`}
            className="max-h-[85vh] max-w-full rounded-[28px] border border-white/15"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      {/* About + Version History + Bug Report */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          {/* About */}
          <section className="glass-card rounded-3xl p-6 space-y-4">
            <h2 className="text-lg font-semibold text-white">About this app</h2>
            <p className="whitespace-pre-line text-sm leading-relaxed text-white/70">
              {app.description}
            </p>
            {app.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-2">
                {app.tags.map((t) => (
                  <span
                    key={t}
                    className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-white/60"
                  >
                    #{t}
                  </span>
                ))}
              </div>
            )}
          </section>

          {/* Reviews & Ratings */}
          <section className="glass-card rounded-3xl p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-white">Ratings & Reviews</h2>
              <span className="text-xs text-white/45">{reviews.length} written</span>
            </div>

            {/* Write a review */}
            <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-5 space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-sm font-medium text-white/85">Rate {app.name}</div>
                <LiquidRating value={reviewRating} onChange={setReviewRating} />
              </div>

              <input
                type="text"
                placeholder="Review headline (optional)"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                className="glass-input"
              />
              <textarea
                rows={3}
                placeholder="Share what worked well, battery impact, UI feel, or bugs..."
                value={reviewBody}
                onChange={(e) => setReviewBody(e.target.value)}
                className="glass-input resize-none"
              />
              {reviewErr && <p className="text-xs text-[#FF9AAB]">{reviewErr}</p>}
              <div className="flex flex-wrap items-center justify-between gap-3">
                {!profile ? (
                  <Link href="/login" className="text-xs font-medium text-mint hover:underline">
                    Sign in with OTP to post your review →
                  </Link>
                ) : (
                  <span className="text-xs text-white/45">
                    Posting as <strong className="text-white/75">{profile.display_name}</strong>
                  </span>
                )}
                <SplitConfirm
                  label="Post Review"
                  confirmLabel="Publish"
                  doneLabel="Published"
                  onConfirm={handleReviewSubmit}
                  className="max-w-[240px]"
                />
              </div>
            </div>

            {/* Reviews list */}
            <div className="space-y-4">
              {reviews.length === 0 ? (
                <p className="py-6 text-center text-sm text-white/45">
                  No written reviews yet. Be the first tester to leave feedback!
                </p>
              ) : (
                reviews.map((rev) => {
                  const rxCounts: Record<ReactionType, number> = rev.reactions ?? {
                    love: 0,
                    fire: 0,
                    star: 0,
                    like: 0,
                    sparkles: 0,
                  };
                  return (
                    <article
                      key={rev.id}
                      className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-white">
                              {rev.author_name}
                            </span>
                            <span className="text-[11px] text-white/40">
                              {timeAgo(rev.created_at)}
                            </span>
                          </div>
                          <div className="mt-0.5 flex items-center gap-0.5">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star
                                key={i}
                                className={cn(
                                  "h-3.5 w-3.5",
                                  i < rev.rating ? "fill-gold text-gold" : "text-white/15"
                                )}
                              />
                            ))}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleHelpful(rev.id)}
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] transition-colors",
                            rev.user_helpful
                              ? "border-mint/40 bg-mint/15 text-mint"
                              : "border-white/10 bg-white/[0.04] text-white/55 hover:text-white"
                          )}
                        >
                          <ThumbsUp className="h-3 w-3" />
                          <span className="tabular-nums">Helpful {rev.helpful_count}</span>
                        </button>
                      </div>

                      {rev.title && (
                        <h3 className="text-sm font-semibold text-white/95">{rev.title}</h3>
                      )}
                      <p className="text-sm leading-relaxed text-white/65">{rev.body}</p>

                      <ReactionDock
                        counts={rxCounts}
                        activeReactions={rev.user_reactions}
                        onReact={(rx) => toggleReaction(rev.id, rx)}
                        compact
                      />
                    </article>
                  );
                })
              )}
            </div>
          </section>
        </div>

        {/* Sidebar */}
        <div className="space-y-6 lg:col-span-4">
          {/* Developer card */}
          <section className="glass-card rounded-3xl p-5 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-white/40">
              Developer
            </h2>
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-full border border-mint/30 bg-mint/10 text-base font-semibold text-mint">
                {app.developer_name.charAt(0).toUpperCase()}
              </div>
              <div>
                <div className="text-sm font-semibold text-white">{app.developer_name}</div>
                <div className="inline-flex items-center gap-1 text-xs text-mint">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Verified Community Creator
                </div>
              </div>
            </div>
            {app.package_name && (
              <div className="rounded-xl border border-white/[0.07] bg-black/40 px-3 py-2 font-mono text-[11px] text-white/55">
                {app.package_name}
              </div>
            )}
          </section>

          {/* Changelog & Version History */}
          <section className="glass-card rounded-3xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-mint" />
              <h2 className="text-sm font-semibold text-white">Version History</h2>
            </div>

            <div className="space-y-3">
              {(app.versions && app.versions.length > 0
                ? app.versions
                : [
                    {
                      id: "curr",
                      app_id: app.id,
                      version: app.current_version,
                      changelog: app.changelog,
                      apk_size_bytes: app.apk_size_bytes,
                      created_at: app.updated_at,
                    },
                  ]
              ).map((ver, i) => (
                <div
                  key={ver.id}
                  className="relative border-l border-white/10 pl-4 pb-1"
                >
                  <span
                    className={cn(
                      "absolute -left-[4.5px] top-1.5 h-2 w-2 rounded-full",
                      i === 0 ? "bg-mint shadow-[0_0_8px_rgba(46,229,157,0.8)]" : "bg-white/25"
                    )}
                  />
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-white tabular-nums">
                      v{ver.version}
                    </span>
                    <span className="text-white/40">{timeAgo(ver.created_at)}</span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-white/55">
                    {ver.changelog}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Report a Bug */}
          <section className="glass-card rounded-3xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Bug className="h-4 w-4 text-[#FF9AAB]" />
              <h2 className="text-sm font-semibold text-white">Found a bug?</h2>
            </div>
            <p className="text-xs leading-relaxed text-white/50">
              Send device details and repro steps directly to{" "}
              {app.developer_name.endsWith("s")
                ? `${app.developer_name}'`
                : `${app.developer_name}'s`}{" "}
              dashboard.
            </p>
            {!bugOpen ? (
              <button
                type="button"
                onClick={() => setBugOpen(true)}
                className="btn-danger w-full h-11"
              >
                <Bug className="h-4 w-4" />
                <span>Report a Bug</span>
              </button>
            ) : (
              <div className="space-y-3 pt-1">
                <input
                  type="text"
                  placeholder="Short bug title"
                  value={bugTitle}
                  onChange={(e) => setBugTitle(e.target.value)}
                  className="glass-input text-xs"
                />
                <textarea
                  rows={3}
                  placeholder="Steps to reproduce..."
                  value={bugDesc}
                  onChange={(e) => setBugDesc(e.target.value)}
                  className="glass-input resize-none text-xs"
                />
                <input
                  type="text"
                  placeholder="Device & Android version (e.g. Pixel 7, Android 14)"
                  value={bugDevice}
                  onChange={(e) => setBugDevice(e.target.value)}
                  className="glass-input text-xs"
                />
                <select
                  value={bugSeverity}
                  onChange={(e) => setBugSeverity(e.target.value as BugSeverity)}
                  className="glass-input text-xs"
                >
                  <option value="low" className="bg-[#0c0d10]">Low severity</option>
                  <option value="medium" className="bg-[#0c0d10]">Medium severity</option>
                  <option value="high" className="bg-[#0c0d10]">High severity</option>
                  <option value="critical" className="bg-[#0c0d10]">Critical crash</option>
                </select>
                {bugErr && <p className="text-xs text-[#FF9AAB]">{bugErr}</p>}
                <SplitConfirm
                  label="Send Report"
                  confirmLabel="Submit"
                  doneLabel="Reported"
                  variant="danger"
                  onConfirm={handleBugSubmit}
                />
                <button
                  type="button"
                  onClick={() => setBugOpen(false)}
                  className="w-full text-center text-xs text-white/40 hover:text-white"
                >
                  Cancel
                </button>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
