import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { MAX_APK_BYTES, MAX_ICON_BYTES, MAX_SCREENSHOT_BYTES } from "./constants";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 MB";
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(mb >= 10 ? 0 : 1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function formatNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(n >= 10_000 ? 0 : 1)}K`;
  return String(n);
}

export function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const sec = Math.floor(diff / 1000);
  if (sec < 60) return "just now";
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.floor(hr / 24);
  if (day < 30) return `${day}d ago`;
  const mo = Math.floor(day / 30);
  if (mo < 12) return `${mo}mo ago`;
  return `${Math.floor(mo / 12)}y ago`;
}

export function isValidHttpsUrl(raw: string): boolean {
  if (!raw.trim()) return true;
  try {
    const u = new URL(raw.trim());
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

export function validateApkFile(file: File): string | null {
  const name = file.name.toLowerCase();
  if (!name.endsWith(".apk")) {
    return "Only Android .apk files are allowed.";
  }
  if (file.size <= 0) {
    return "The selected APK file is empty.";
  }
  if (file.size > MAX_APK_BYTES) {
    return "APK exceeds the 50 MB Supabase free-tier limit. Host it on GitHub Releases and paste the HTTPS link instead.";
  }
  return null;
}

export function validateImageFile(file: File, kind: "icon" | "screenshot"): string | null {
  const allowed = ["image/png", "image/jpeg", "image/webp"];
  if (!allowed.includes(file.type)) {
    return "Only PNG, JPG, or WebP images are supported.";
  }
  const limit = kind === "icon" ? MAX_ICON_BYTES : MAX_SCREENSHOT_BYTES;
  if (file.size > limit) {
    return `${kind === "icon" ? "Icon" : "Screenshot"} exceeds the ${formatBytes(limit)} limit.`;
  }
  return null;
}

export function getClientFingerprint(): string {
  if (typeof window === "undefined") return "ssr";
  const key = "amitkode_client_fp";
  let existing = window.localStorage.getItem(key);
  if (!existing) {
    existing =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID().slice(0, 16)
        : Math.random().toString(36).slice(2, 18);
    window.localStorage.setItem(key, existing);
  }
  return existing;
}

/**
 * Generates a lightweight placeholder manifest text blob when downloading demo apps
 * so preview downloads trigger a real browser file save with zero fake APK binaries.
 */
export function buildDemoManifestBlob(app: {
  name: string;
  slug: string;
  current_version: string;
  developer_name: string;
  package_name?: string | null;
  tagline: string;
}): Blob {
  const content = [
    `AMITKODE Community App Store — Demo Listing Info`,
    `================================================`,
    `App Name:    ${app.name}`,
    `Package:     ${app.package_name || `dev.amitkode.${app.slug}`}`,
    `Version:     ${app.current_version}`,
    `Developer:   ${app.developer_name}`,
    `Summary:     ${app.tagline}`,
    ``,
    `NOTE (Honest Preview):`,
    `This is a demo catalog record seeded to showcase the store UI.`,
    `No executable APK binary is bundled in demo mode.`,
    `Connect Supabase and publish your own .apk to serve real Android installs.`,
  ].join("\n");
  return new Blob([content], { type: "text/plain;charset=utf-8" });
}
