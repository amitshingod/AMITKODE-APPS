"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, ShieldCheck } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { FaceIDUnlock } from "@/components/interactions/FaceIDUnlock";

export default function LoginPage() {
  const router = useRouter();
  const { signInWithGoogle, profile, authError } = useStore();
  const [busy, setBusy] = useState(false);
  const [unlocking, setUnlocking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [browserUrl, setBrowserUrl] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const u = new URL(window.location.href);
    if (u.hostname === "127.0.0.1") {
      u.hostname = "localhost";
      window.location.replace(u.toString());
      return;
    }
    setBrowserUrl(u.toString());
  }, []);

  useEffect(() => {
    if (profile && !unlocking) {
      router.replace("/dashboard");
    }
  }, [profile, unlocking, router]);

  const handleGoogle = async () => {
    setError(null);
    setBusy(true);
    const res = await signInWithGoogle();
    setBusy(false);
    if (res.ok) {
      setUnlocking(true);
      return;
    }
    setError(res.error || "Sign-in could not complete.");
  };

  const showOpenBrowser =
    typeof error === "string" &&
    (error.includes("popup-blocked") ||
      error.includes("popup-closed") ||
      error.includes("cancelled-popup") ||
      error.includes("unauthorized-domain"));

  return (
    <div className="mx-auto flex max-w-md flex-col items-center justify-center pb-28 pt-4 sm:pt-8">
      <div className="glass-card relative w-full overflow-hidden rounded-[32px] p-7 sm:p-8">
        <div className="pointer-events-none absolute -top-20 left-1/2 h-48 w-48 -translate-x-1/2 rounded-full bg-mint/15 blur-[70px]" />

        {unlocking ? (
          <div className="relative z-10 space-y-4 py-3 text-center">
            <h2 className="text-lg font-semibold text-white">Verified with Google</h2>
            <FaceIDUnlock
              label="Unlocked"
              onUnlocked={() => {
                router.push("/dashboard");
              }}
            />
            <p className="text-xs text-white/40">Opening your Developer Dashboard...</p>
          </div>
        ) : (
          <div className="relative z-10 space-y-6 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-mint/30 bg-mint/10 text-mint shadow-mint">
              <ShieldCheck className="h-7 w-7" />
            </div>

            <div className="space-y-2">
              <h1 className="text-2xl font-semibold tracking-tight text-white">
                Sign in to AMITKODE Store
              </h1>
              <p className="text-sm leading-relaxed text-white/55">
                Real Firebase Authentication powered by Google Sign-In. Publish apps, leave verified reviews, bookmark updates, and report bugs.
              </p>
            </div>

            <button
              type="button"
              onClick={handleGoogle}
              disabled={busy}
              className="btn-mint h-12 w-full gap-3 text-[15px]"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
                <path
                  fill="#050505"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#050505"
                  fillOpacity="0.82"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#050505"
                  fillOpacity="0.72"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#050505"
                  fillOpacity="0.9"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              <span>{busy ? "Opening Google..." : "Continue with Google"}</span>
            </button>

            {(error || authError) && (
              <div className="space-y-2 rounded-2xl border border-danger/30 bg-danger/10 p-3 text-left text-xs text-[#FF9AAB]">
                <p>{error || authError}</p>
                {showOpenBrowser && browserUrl && (
                  <a
                    href={browserUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-semibold text-mint underline"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Open in Browser to Sign In
                  </a>
                )}
              </div>
            )}

            <p className="text-[11px] text-white/35">
              Your email stays private in owner-only storage and is never shared publicly.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
