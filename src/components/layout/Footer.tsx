import React from "react";
import Link from "next/link";
import { ArrowUpRight, Instagram, Send, Youtube } from "lucide-react";
import { COMMUNITY_LINKS } from "@/lib/constants";

export function Footer() {
  return (
    <footer className="mt-20 border-t border-white/[0.06] bg-[#050505] pb-28 pt-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid gap-10 md:grid-cols-3">
          {/* Brand */}
          <div className="space-y-3">
            <div className="text-base font-semibold tracking-tight text-white">
              AMITKODE <span className="text-mint">Store</span>
            </div>
            <p className="max-w-xs text-sm leading-relaxed text-white/45">
              Open community Android app store built strictly on ₹0 free-tier infrastructure
              with Next.js 15, Supabase, and Vercel.
            </p>
            <div className="flex flex-wrap gap-2 pt-1 text-xs">
              <Link href="/about" className="glass-pill rounded-full px-3 py-1 text-white/65 hover:text-white">
                Free Tier Architecture
              </Link>
              <Link href="/publish" className="glass-pill rounded-full px-3 py-1 text-white/65 hover:text-white">
                Publish App
              </Link>
            </div>
          </div>

          {/* Explore */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-white/40">
              Platform
            </h3>
            <ul className="space-y-2 text-sm text-white/60">
              <li><Link href="/discover" className="hover:text-mint transition-colors">Discover & Categories</Link></li>
              <li><Link href="/search" className="hover:text-mint transition-colors">Live Search</Link></li>
              <li><Link href="/dashboard" className="hover:text-mint transition-colors">Developer Dashboard</Link></li>
              <li><Link href="/admin" className="hover:text-mint transition-colors">Admin Moderation</Link></li>
              <li><Link href="/bookmarks" className="hover:text-mint transition-colors">Saved Bookmarks</Link></li>
              <li><Link href="/notifications" className="hover:text-mint transition-colors">Notifications</Link></li>
            </ul>
          </div>

          {/* Support & Community links (exact user URLs) */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-white/40">
              Support & Community
            </h3>
            <div className="grid gap-2 text-sm">
              <a
                href={COMMUNITY_LINKS.youtubeMain}
                target="_blank"
                rel="noopener noreferrer"
                className="glass-pill flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-white/75 transition-colors hover:border-mint/40 hover:text-white"
              >
                <span className="flex items-center gap-2.5">
                  <Youtube className="h-4 w-4 text-[#FF5D73]" />
                  <span>YouTube · OneShot</span>
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 text-white/35" />
              </a>
              <a
                href={COMMUNITY_LINKS.instagramPersonal}
                target="_blank"
                rel="noopener noreferrer"
                className="glass-pill flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-white/75 transition-colors hover:border-mint/40 hover:text-white"
              >
                <span className="flex items-center gap-2.5">
                  <Instagram className="h-4 w-4 text-[#FF5C8A]" />
                  <span>Instagram · @amit.shingad</span>
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 text-white/35" />
              </a>
              <a
                href={COMMUNITY_LINKS.telegram}
                target="_blank"
                rel="noopener noreferrer"
                className="glass-pill flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-white/75 transition-colors hover:border-mint/40 hover:text-white"
              >
                <span className="flex items-center gap-2.5">
                  <Send className="h-4 w-4 text-sky" />
                  <span>Telegram · ai_to_make_master</span>
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 text-white/35" />
              </a>
              <div className="flex flex-wrap gap-2 pt-1 text-xs text-white/55">
                <a
                  href={COMMUNITY_LINKS.instagramAmitkode}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 hover:border-mint/40 hover:text-white"
                >
                  <Instagram className="h-3.5 w-3.5 text-mint" />
                  <span>AMITKODE {COMMUNITY_LINKS.instagramAmitkodeHandle}</span>
                </a>
                <a
                  href={COMMUNITY_LINKS.youtubeAmitkode}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 hover:border-mint/40 hover:text-white"
                >
                  <Youtube className="h-3.5 w-3.5 text-mint" />
                  <span>{COMMUNITY_LINKS.youtubeAmitkodeHandle}</span>
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-white/[0.06] pt-6 text-xs text-white/35 sm:flex-row">
          <span>© {new Date().getFullYear()} AMITKODE Community App Store · Open Source & ₹0 Hosting</span>
          <span>Powered by Next.js 15 · Supabase · Vercel</span>
        </div>
      </div>
    </footer>
  );
}
