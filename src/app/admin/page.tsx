"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, ShieldAlert, ShieldCheck, Sparkles, XCircle } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { SplitConfirm } from "@/components/interactions/SplitConfirm";
import { EmptyState } from "@/components/ui/EmptyState";
import { cn, formatNumber } from "@/lib/utils";

export default function AdminPage() {
  const {
    profile,
    isSupabaseLive,
    allApps,
    bugs,
    approveApp,
    rejectApp,
    toggleFeatured,
    toggleDemoAdminRole,
  } = useStore();

  const [rejectReasons, setRejectReasons] = useState<Record<string, string>>({});

  const pending = useMemo(() => allApps.filter((a) => a.status === "pending"), [allApps]);
  const approved = useMemo(() => allApps.filter((a) => a.status === "approved"), [allApps]);

  const isAdmin = profile?.role === "admin";

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-xl py-10 space-y-4">
        <div className="glass-card flex flex-col items-center rounded-[32px] p-10 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-danger/35 bg-danger/12 text-[#FF9AAB]">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-2xl font-semibold text-white">Admin Access Required</h1>
          <p className="mt-2 max-w-md text-sm text-white/55">
            {isSupabaseLive
              ? "Your account must have role = 'admin' in Supabase public.profiles to approve or reject community submissions."
              : "In Demo Preview Mode you can safely toggle local admin preview to test the approval queue, feature toggle, and rejections."}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {!isSupabaseLive ? (
              <button type="button" onClick={toggleDemoAdminRole} className="btn-mint">
                <ShieldCheck className="h-4 w-4" />
                <span>Enable Local Admin Preview</span>
              </button>
            ) : (
              <Link href="/" className="btn-glass">
                Back Home
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-10">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-mint">
            Moderation Console
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-white">
            Admin Approval Queue
          </h1>
          <p className="mt-1 text-sm text-white/50">
            {pending.length} pending · {approved.length} live · {bugs.filter((b) => b.status === "open").length} open bugs
          </p>
        </div>
        {!isSupabaseLive && (
          <button type="button" onClick={toggleDemoAdminRole} className="btn-glass h-9 text-xs">
            Exit Demo Admin
          </button>
        )}
      </div>

      {/* Pending queue */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-white">Pending Review ({pending.length})</h2>
        {pending.length === 0 ? (
          <EmptyState
            title="Review queue is empty"
            description="Every community submission has been moderated."
          />
        ) : (
          pending.map((app) => (
            <div key={app.id} className="glass-card rounded-3xl p-5 space-y-4">
              <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <div className="flex items-start gap-4">
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-white/15 bg-black">
                    {app.icon_url && (
                      <img src={app.icon_url} alt={app.name} className="h-full w-full object-cover" />
                    )}
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-white">{app.name}</h3>
                      <span className="rounded-full border border-gold/30 bg-gold/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-gold">
                        Pending
                      </span>
                      <span className="text-xs text-white/45">
                        v{app.current_version} · {app.category}
                      </span>
                    </div>
                    <p className="text-xs text-white/60">Submitted by {app.developer_name}</p>
                    <p className="text-sm text-white/75">{app.tagline}</p>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-3 border-t border-white/[0.06] pt-4 md:flex-row md:items-center">
                <input
                  type="text"
                  placeholder="Optional rejection reason..."
                  value={rejectReasons[app.id] || ""}
                  onChange={(e) =>
                    setRejectReasons((prev) => ({ ...prev, [app.id]: e.target.value }))
                  }
                  className="glass-input flex-1 text-xs"
                />
                <div className="flex flex-wrap items-center gap-2.5">
                  <SplitConfirm
                    label="Approve"
                    confirmLabel="Approve"
                    doneLabel="Live"
                    icon={<CheckCircle2 className="h-4 w-4" />}
                    onConfirm={async () => {
                      await approveApp(app.id);
                    }}
                    className="w-[180px] h-10 [&>button]:h-10 [&_div]:h-10"
                  />
                  <SplitConfirm
                    label="Reject"
                    confirmLabel="Reject"
                    doneLabel="Rejected"
                    variant="danger"
                    icon={<XCircle className="h-4 w-4" />}
                    onConfirm={async () => {
                      await rejectApp(
                        app.id,
                        rejectReasons[app.id] || "Does not meet community guidelines."
                      );
                    }}
                    className="w-[170px] h-10 [&>button]:h-10 [&_div]:h-10"
                  />
                </div>
              </div>
            </div>
          ))
        )}
      </section>

      {/* Featured Catalog Manager */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-white">Live Catalog & Featured Picks</h2>
        <div className="grid gap-3 md:grid-cols-2">
          {approved.map((app) => (
            <div
              key={app.id}
              className="glass-card flex items-center justify-between gap-3 rounded-2xl p-4"
            >
              <div className="min-w-0">
                <Link href={`/apps/${app.slug}`} className="truncate text-sm font-semibold text-white hover:text-mint block">
                  {app.name}
                </Link>
                <div className="text-xs text-white/45">
                  {app.category} · {formatNumber(app.downloads_count)} dl
                </div>
              </div>
              <button
                type="button"
                onClick={() => toggleFeatured(app.id)}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all",
                  app.is_featured
                    ? "border-gold/45 bg-gold/15 text-gold"
                    : "border-white/10 bg-white/[0.04] text-white/55 hover:text-white"
                )}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{app.is_featured ? "Featured" : "Feature"}</span>
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
