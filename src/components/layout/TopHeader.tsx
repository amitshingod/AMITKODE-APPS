"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  Bookmark,
  LayoutDashboard,
  Plus,
  Search,
  ShieldCheck,
  User,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { cn } from "@/lib/utils";

export function TopHeader() {
  const pathname = usePathname();
  const { profile, unreadCount, isSupabaseLive } = useStore();

  const navLinks = [
    { href: "/", label: "Home" },
    { href: "/discover", label: "Discover" },
    { href: "/publish", label: "Publish" },
    { href: "/about", label: "About" },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#050505]/75 backdrop-blur-2xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        {/* Brand mark */}
        <Link href="/" className="group flex items-center gap-2.5 shrink-0">
          <span className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-mint/30 bg-mint/10 shadow-[0_0_20px_-6px_rgba(46,229,157,0.45)] transition-transform duration-300 group-hover:scale-105">
            <svg viewBox="0 0 24 24" className="h-5 w-5 text-mint" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z" />
              <path d="M12 12l8-4.5M12 12v9M12 12L4 7.5" />
            </svg>
          </span>
          <div className="leading-none">
            <div className="text-[14px] font-semibold tracking-tight text-white">
              AMITKODE <span className="text-mint">Store</span>
            </div>
            <div className="mt-0.5 flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-white/40">
              <span>Community Apps</span>
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  isSupabaseLive ? "bg-mint" : "bg-gold"
                )}
                title={isSupabaseLive ? "Live · Supabase" : "Demo Preview Mode"}
              />
            </div>
          </div>
        </Link>

        {/* Desktop links */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary navigation">
          {navLinks.map((link) => {
            const active =
              link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-sm font-medium transition-all duration-200",
                  active
                    ? "bg-white/[0.1] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]"
                    : "text-white/55 hover:bg-white/[0.05] hover:text-white"
                )}
              >
                {link.label}
              </Link>
            );
          })}
          {profile && (
            <Link
              href="/dashboard"
              className={cn(
                "rounded-full px-3.5 py-1.5 text-sm font-medium transition-all",
                pathname.startsWith("/dashboard")
                  ? "bg-white/[0.1] text-white"
                  : "text-white/55 hover:bg-white/[0.05] hover:text-white"
              )}
            >
              Dashboard
            </Link>
          )}
          <Link
            href="/admin"
            className={cn(
              "rounded-full px-3.5 py-1.5 text-sm font-medium transition-all",
              pathname.startsWith("/admin")
                ? "bg-mint/15 text-mint"
                : "text-white/45 hover:bg-white/[0.05] hover:text-white/90"
            )}
          >
            Admin
          </Link>
        </nav>

        {/* Right utilities */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <Link
            href="/search"
            aria-label="Search apps"
            className="glass-pill flex h-9 w-9 items-center justify-center rounded-full text-white/70 transition-colors hover:border-mint/40 hover:text-white"
          >
            <Search className="h-4 w-4" />
          </Link>
          <Link
            href="/bookmarks"
            aria-label="Bookmarks"
            className="glass-pill hidden h-9 w-9 items-center justify-center rounded-full text-white/70 transition-colors hover:border-mint/40 hover:text-white sm:flex"
          >
            <Bookmark className="h-4 w-4" />
          </Link>
          <Link
            href="/notifications"
            aria-label="Notifications"
            className="glass-pill relative flex h-9 w-9 items-center justify-center rounded-full text-white/70 transition-colors hover:border-mint/40 hover:text-white"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-mint shadow-[0_0_8px_rgba(46,229,157,0.8)]" />
            )}
          </Link>

          <Link
            href="/publish"
            className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-full bg-mint px-3.5 text-xs font-semibold text-[#050505] shadow-[0_0_20px_-6px_rgba(46,229,157,0.55)] transition-transform hover:scale-[1.03] active:scale-95"
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.6]" />
            <span>Submit</span>
          </Link>

          {profile ? (
            <Link
              href="/profile"
              className="glass-pill flex h-9 items-center gap-2 rounded-full pl-1.5 pr-3 text-xs font-medium text-white/90 transition-colors hover:border-mint/40"
            >
              <span className="flex h-6 w-6 items-center justify-center overflow-hidden rounded-full bg-mint/20 text-[11px] font-semibold text-mint">
                {profile.avatar_url ? (
                  <img src={profile.avatar_url} alt={profile.display_name} className="h-full w-full object-cover" />
                ) : (
                  profile.display_name.charAt(0).toUpperCase()
                )}
              </span>
              <span className="hidden max-w-[90px] truncate sm:inline">
                {profile.display_name}
              </span>
            </Link>
          ) : (
            <Link
              href="/login"
              className="glass-pill flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-white/85 transition-colors hover:border-mint/40 hover:text-white"
            >
              <User className="h-3.5 w-3.5" />
              <span>Sign in</span>
            </Link>
          )}
        </div>
      </div>

      {/* Subtle quick row for Dashboard/Admin on tiny mobile */}
      {profile && (
        <div className="flex items-center gap-2 overflow-x-auto border-t border-white/[0.04] px-4 py-1.5 md:hidden no-scrollbar">
          <Link href="/dashboard" className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/[0.05] px-2.5 py-1 text-[11px] text-white/70">
            <LayoutDashboard className="h-3 w-3 text-mint" /> Dashboard
          </Link>
          <Link href="/admin" className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/[0.05] px-2.5 py-1 text-[11px] text-white/70">
            <ShieldCheck className="h-3 w-3 text-mint" /> Admin
          </Link>
          <Link href="/bookmarks" className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/[0.05] px-2.5 py-1 text-[11px] text-white/70">
            <Bookmark className="h-3 w-3 text-sky" /> Saved
          </Link>
        </div>
      )}
    </header>
  );
}
