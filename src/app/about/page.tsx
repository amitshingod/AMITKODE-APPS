import React from "react";
import Link from "next/link";
import { ArrowUpRight, Instagram, Send, ShieldCheck, Wallet, Youtube } from "lucide-react";
import { COMMUNITY_LINKS, FREE_TIER_LIMITS } from "@/lib/constants";

export const metadata = {
  title: "About & Free Tier Transparency",
  description:
    "How AMITKODE Community App Store runs completely free (₹0) on Next.js 15, Supabase free tier, and Vercel.",
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-10 pb-10">
      <section className="glass-card relative overflow-hidden rounded-[32px] p-7 sm:p-10">
        <div className="pointer-events-none absolute -right-16 -top-16 h-60 w-60 rounded-full bg-mint/15 blur-[90px]" />
        <div className="relative z-10 space-y-4">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-mint/30 bg-mint/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-mint">
            <Wallet className="h-3.5 w-3.5" />
            <span>Strict ₹0 Architecture</span>
          </span>
          <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Built for indie developers, hosted for ₹0.
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-white/65 sm:text-base">
            AMITKODE Community App Store is a completely open-source Android discovery and testing platform.
            No paid APIs, no credit cards, no ad trackers, and no listing fees. Everything runs on free-tier
            infrastructure you can self-deploy in minutes.
          </p>
        </div>
      </section>

      {/* Honest Free-Tier Limits Table */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-mint" />
          <h2 className="text-xl font-semibold text-white">
            Honest Free-Tier Limits &amp; Free Alternatives
          </h2>
        </div>

        <div className="grid gap-3">
          {FREE_TIER_LIMITS.map((row) => (
            <div key={row.resource} className="glass-card rounded-2xl p-5 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-white">{row.resource}</h3>
                <span className="rounded-full border border-white/12 bg-white/[0.05] px-2.5 py-0.5 text-[11px] text-white/70">
                  {row.freeLimit}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-white/55">
                <strong className="text-mint/90">Free alternative:</strong> {row.alternative}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Creator & Community */}
      <section className="glass-card rounded-[30px] p-7 space-y-5">
        <div>
          <h2 className="text-xl font-semibold text-white">Connect with the Creator</h2>
          <p className="mt-1 text-sm text-white/50">
            Follow updates, share your APK, and join the builder community.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <a
            href={COMMUNITY_LINKS.youtubeMain}
            target="_blank"
            rel="noopener noreferrer"
            className="glass-pill flex items-center justify-between rounded-2xl p-4 text-sm text-white/85 hover:border-mint/40"
          >
            <span className="flex items-center gap-3">
              <Youtube className="h-5 w-5 text-[#FF5D73]" />
              <span>YouTube · OneShot</span>
            </span>
            <ArrowUpRight className="h-4 w-4 text-white/40" />
          </a>
          <a
            href={COMMUNITY_LINKS.instagramPersonal}
            target="_blank"
            rel="noopener noreferrer"
            className="glass-pill flex items-center justify-between rounded-2xl p-4 text-sm text-white/85 hover:border-mint/40"
          >
            <span className="flex items-center gap-3">
              <Instagram className="h-5 w-5 text-[#FF5C8A]" />
              <span>Instagram · @amit.shingad</span>
            </span>
            <ArrowUpRight className="h-4 w-4 text-white/40" />
          </a>
          <a
            href={COMMUNITY_LINKS.telegram}
            target="_blank"
            rel="noopener noreferrer"
            className="glass-pill flex items-center justify-between rounded-2xl p-4 text-sm text-white/85 hover:border-mint/40"
          >
            <span className="flex items-center gap-3">
              <Send className="h-5 w-5 text-sky" />
              <span>Telegram · ai_to_make_master</span>
            </span>
            <ArrowUpRight className="h-4 w-4 text-white/40" />
          </a>
          <a
            href={COMMUNITY_LINKS.youtubeAmitkode}
            target="_blank"
            rel="noopener noreferrer"
            className="glass-pill flex items-center justify-between rounded-2xl p-4 text-sm text-white/85 hover:border-mint/40"
          >
            <span className="flex items-center gap-3">
              <Youtube className="h-5 w-5 text-mint" />
              <span>AMITKODE · {COMMUNITY_LINKS.youtubeAmitkodeHandle}</span>
            </span>
            <ArrowUpRight className="h-4 w-4 text-white/40" />
          </a>
        </div>
        <div className="pt-2">
          <Link href="/publish" className="btn-mint">
            Publish Your First App
          </Link>
        </div>
      </section>
    </div>
  );
}
