"use client";

import React from "react";
import Link from "next/link";
import { Bell, Bug, CheckCheck, CheckCircle2, Sparkles, XCircle } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { EmptyState } from "@/components/ui/EmptyState";
import { cn, timeAgo } from "@/lib/utils";

export default function NotificationsPage() {
  const { notifications, unreadCount, markNotificationRead, markAllNotificationsRead } = useStore();

  return (
    <div className="mx-auto max-w-3xl space-y-7 pb-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-mint">
            Activity
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-white">
            Notifications
          </h1>
          <p className="mt-1 text-sm text-white/50">
            {unreadCount > 0 ? `${unreadCount} unread update${unreadCount === 1 ? "" : "s"}` : "All caught up"}
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="btn-glass h-10 px-4 text-xs"
          >
            <CheckCheck className="h-4 w-4 text-mint" />
            <span>Mark all read</span>
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <EmptyState
          title="No notifications yet"
          description="Approval decisions, new versions of bookmarked apps, and bug updates appear here."
          actionLabel="Discover Apps"
          actionHref="/discover"
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => {
            const Icon =
              n.type === "app_approved"
                ? CheckCircle2
                : n.type === "app_rejected"
                ? XCircle
                : n.type === "new_version"
                ? Sparkles
                : n.type === "bug_report" || n.type === "bug_fixed"
                ? Bug
                : Bell;
            const iconColor =
              n.type === "app_approved" || n.type === "bug_fixed"
                ? "text-mint"
                : n.type === "app_rejected"
                ? "text-[#FF9AAB]"
                : n.type === "new_version"
                ? "text-sky"
                : "text-gold";

            const body = (
              <div
                onClick={() => markNotificationRead(n.id)}
                className={cn(
                  "glass-card flex cursor-pointer items-start gap-4 rounded-3xl p-4 transition-all hover:border-white/20",
                  !n.is_read && "border-mint/30 bg-mint/[0.04]"
                )}
              >
                <div className={cn("mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/[0.06]", iconColor)}>
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-white">{n.title}</h3>
                    <span className="shrink-0 text-[11px] text-white/40">{timeAgo(n.created_at)}</span>
                  </div>
                  <p className="text-xs leading-relaxed text-white/60">{n.message}</p>
                </div>
                {!n.is_read && (
                  <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-mint shadow-[0_0_8px_rgba(46,229,157,0.85)]" />
                )}
              </div>
            );

            return n.app_slug ? (
              <Link key={n.id} href={`/apps/${n.app_slug}`} className="block">
                {body}
              </Link>
            ) : (
              <div key={n.id}>{body}</div>
            );
          })}
        </div>
      )}
    </div>
  );
}
