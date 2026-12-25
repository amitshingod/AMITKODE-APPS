"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ImagePlus,
  Link as LinkIcon,
  Rocket,
  Upload,
  X,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { SplitConfirm } from "@/components/interactions/SplitConfirm";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  ACCENT_SWATCHES,
  APP_CATEGORIES,
  MAX_APK_BYTES,
  MAX_SCREENSHOTS_COUNT,
} from "@/lib/constants";
import { cn, formatBytes, isValidHttpsUrl, validateApkFile, validateImageFile } from "@/lib/utils";

export default function PublishPage() {
  const router = useRouter();
  const { profile, submitApp } = useStore();

  const [name, setName] = useState("");
  const [tagline, setTagline] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<string>("Productivity");
  const [version, setVersion] = useState("1.0.0");
  const [packageName, setPackageName] = useState("");
  const [minAndroid, setMinAndroid] = useState("9.0");
  const [tagsRaw, setTagsRaw] = useState("");
  const [changelog, setChangelog] = useState("Initial community release.");
  const [accent, setAccent] = useState<string>(ACCENT_SWATCHES[0]);
  const [externalApkUrl, setExternalApkUrl] = useState("");

  const [iconFile, setIconFile] = useState<File | null>(null);
  const [iconPreview, setIconPreview] = useState<string | null>(null);
  const [screenshots, setScreenshots] = useState<File[]>([]);
  const [shotPreviews, setShotPreviews] = useState<string[]>([]);
  const [apkFile, setApkFile] = useState<File | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [submittedSlug, setSubmittedSlug] = useState<string | null>(null);

  if (!profile) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <EmptyState
          title="Sign in to publish an app"
          description="Any community developer can publish apps for free. Sign in with Email OTP or Google to submit your APK to the review queue."
          actionLabel="Sign in with OTP"
          actionHref="/login"
        />
      </div>
    );
  }

  if (submittedSlug) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <div className="glass-card flex flex-col items-center rounded-[32px] p-10 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full border border-mint/40 bg-mint/15 text-mint shadow-mint">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h1 className="mt-5 text-2xl font-semibold text-white">Submitted for Review</h1>
          <p className="mt-2 max-w-md text-sm text-white/60">
            Your app is now in the Admin Approval Queue. Once approved, it will appear live on Home, Discover, and Search.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link href="/dashboard" className="btn-mint">
              Open Developer Dashboard
            </Link>
            <Link href="/admin" className="btn-glass">
              View Admin Queue
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const handleIconPick = (file: File | undefined) => {
    if (!file) return;
    const err = validateImageFile(file, "icon");
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setIconFile(file);
    setIconPreview(URL.createObjectURL(file));
  };

  const handleShotsPick = (files: FileList | null) => {
    if (!files) return;
    const arr = Array.from(files);
    if (screenshots.length + arr.length > MAX_SCREENSHOTS_COUNT) {
      setError(`Maximum ${MAX_SCREENSHOTS_COUNT} screenshots allowed.`);
      return;
    }
    for (const f of arr) {
      const err = validateImageFile(f, "screenshot");
      if (err) {
        setError(err);
        return;
      }
    }
    setError(null);
    setScreenshots((prev) => [...prev, ...arr]);
    setShotPreviews((prev) => [...prev, ...arr.map((f) => URL.createObjectURL(f))]);
  };

  const handleApkPick = (file: File | undefined) => {
    if (!file) return;
    const err = validateApkFile(file);
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setApkFile(file);
  };

  const handleSubmit = async () => {
    setError(null);
    if (name.trim().length < 2) {
      setError("App name must be at least 2 characters.");
      throw new Error("validation");
    }
    if (tagline.trim().length < 6) {
      setError("Add a crisp one-line tagline (at least 6 characters).");
      throw new Error("validation");
    }
    if (description.trim().length < 15) {
      setError("Description should be at least 15 characters.");
      throw new Error("validation");
    }
    if (!/^\d+\.\d+(\.\d+)?$/.test(version.trim())) {
      setError("Use semantic version format like 1.0.0.");
      throw new Error("validation");
    }
    if (externalApkUrl && !isValidHttpsUrl(externalApkUrl)) {
      setError("External APK link must be a valid https:// URL.");
      throw new Error("validation");
    }
    const tags = tagsRaw
      .split(",")
      .map((t) => t.trim().toLowerCase().replace(/[^a-z0-9-]/g, ""))
      .filter(Boolean)
      .slice(0, 8);

    const res = await submitApp({
      name,
      tagline,
      description,
      category,
      tags,
      current_version: version,
      package_name: packageName,
      min_android: minAndroid,
      changelog,
      accent_color: accent,
      iconFile,
      screenshotFiles: screenshots,
      apkFile,
      external_apk_url: externalApkUrl,
    });
    if (!res.ok || !res.app) {
      setError(res.error || "Submission failed.");
      throw new Error("failed");
    }
    setSubmittedSlug(res.app.slug);
    router.prefetch("/dashboard");
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8 pb-10">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-mint">
          Creator Studio
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-white">
          Publish an Android App
        </h1>
        <p className="mt-1 text-sm text-white/50">
          Direct APK uploads are capped at 50 MB on the Supabase free tier. Larger builds? Link GitHub Releases (₹0, up to 2 GB).
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Form */}
        <div className="glass-card space-y-6 rounded-[30px] p-6 sm:p-8 lg:col-span-8">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5 sm:col-span-2">
              <span className="text-xs font-medium text-white/65">App Name *</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. PulseFocus"
                className="glass-input"
                maxLength={60}
              />
            </label>

            <label className="block space-y-1.5 sm:col-span-2">
              <span className="text-xs font-medium text-white/65">Short Tagline *</span>
              <input
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="One-line pitch shown on store cards"
                className="glass-input"
                maxLength={120}
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-white/65">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="glass-input"
              >
                {APP_CATEGORIES.filter((c) => c !== "All").map((cat) => (
                  <option key={cat} value={cat} className="bg-[#0c0d10]">
                    {cat}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-white/65">Version *</span>
              <input
                type="text"
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                placeholder="1.0.0"
                className="glass-input tabular-nums"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-white/65">Package Name</span>
              <input
                type="text"
                value={packageName}
                onChange={(e) => setPackageName(e.target.value)}
                placeholder="dev.you.myapp"
                className="glass-input font-mono text-xs"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-white/65">Minimum Android</span>
              <select
                value={minAndroid}
                onChange={(e) => setMinAndroid(e.target.value)}
                className="glass-input"
              >
                {["8.0", "8.1", "9.0", "10.0", "11.0", "12.0", "13.0", "14.0"].map((v) => (
                  <option key={v} value={v} className="bg-[#0c0d10]">
                    Android {v}+
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5 sm:col-span-2">
              <span className="text-xs font-medium text-white/65">Full Description *</span>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Explain features, privacy stance, offline support, and permissions..."
                className="glass-input resize-none"
              />
            </label>

            <label className="block space-y-1.5 sm:col-span-2">
              <span className="text-xs font-medium text-white/65">Tags (comma separated)</span>
              <input
                type="text"
                value={tagsRaw}
                onChange={(e) => setTagsRaw(e.target.value)}
                placeholder="amoled, offline, open-source, utility"
                className="glass-input"
              />
            </label>

            <label className="block space-y-1.5 sm:col-span-2">
              <span className="text-xs font-medium text-white/65">Release Changelog</span>
              <textarea
                rows={2}
                value={changelog}
                onChange={(e) => setChangelog(e.target.value)}
                className="glass-input resize-none"
              />
            </label>
          </div>

          {/* Accent Picker */}
          <div className="space-y-2">
            <span className="text-xs font-medium text-white/65">Card Accent Color</span>
            <div className="flex flex-wrap gap-2.5">
              {ACCENT_SWATCHES.map((col) => (
                <button
                  key={col}
                  type="button"
                  onClick={() => setAccent(col)}
                  aria-label={`Select accent ${col}`}
                  className={cn(
                    "h-8 w-8 rounded-full border-2 transition-transform",
                    accent === col ? "scale-110 border-white" : "border-transparent opacity-75 hover:opacity-100"
                  )}
                  style={{ backgroundColor: col }}
                />
              ))}
            </div>
          </div>

          {/* Icon & Screenshots */}
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-white/20 bg-white/[0.02] p-5 text-center transition-colors hover:border-mint/50">
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => handleIconPick(e.target.files?.[0])}
              />
              {iconPreview ? (
                <img src={iconPreview} alt="Icon preview" className="h-16 w-16 rounded-2xl object-cover" />
              ) : (
                <ImagePlus className="h-6 w-6 text-mint" />
              )}
              <span className="mt-2 text-xs font-medium text-white/80">
                {iconFile ? iconFile.name : "Upload App Icon"}
              </span>
              <span className="mt-0.5 text-[10.5px] text-white/40">PNG/JPG/WebP · Max 2 MB</span>
            </label>

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-white/20 bg-white/[0.02] p-5 text-center transition-colors hover:border-mint/50">
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                multiple
                className="hidden"
                onChange={(e) => handleShotsPick(e.target.files)}
              />
              <Upload className="h-6 w-6 text-sky" />
              <span className="mt-2 text-xs font-medium text-white/80">
                Add Screenshots ({screenshots.length}/{MAX_SCREENSHOTS_COUNT})
              </span>
              <span className="mt-0.5 text-[10.5px] text-white/40">Up to 6 · Max 5 MB each</span>
            </label>
          </div>

          {shotPreviews.length > 0 && (
            <div className="flex gap-2.5 overflow-x-auto pb-1">
              {shotPreviews.map((src, idx) => (
                <div key={idx} className="relative shrink-0">
                  <img src={src} alt={`Shot ${idx + 1}`} className="h-28 w-16 rounded-xl border border-white/15 object-cover" />
                  <button
                    type="button"
                    onClick={() => {
                      setScreenshots((p) => p.filter((_, i) => i !== idx));
                      setShotPreviews((p) => p.filter((_, i) => i !== idx));
                    }}
                    className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-danger text-white"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* APK Upload */}
          <div className="space-y-3 rounded-2xl border border-white/10 bg-black/35 p-4">
            <label className="flex cursor-pointer items-center justify-between gap-3">
              <input
                type="file"
                accept=".apk,application/vnd.android.package-archive"
                className="hidden"
                onChange={(e) => handleApkPick(e.target.files?.[0])}
              />
              <div className="min-w-0">
                <div className="text-sm font-medium text-white">
                  {apkFile ? apkFile.name : "Upload .APK File (Supabase Storage)"}
                </div>
                <div className="text-xs text-white/45">
                  {apkFile
                    ? `${formatBytes(apkFile.size)} / ${formatBytes(MAX_APK_BYTES)} free cap`
                    : "Validated client & server-side · max 50 MB"}
                </div>
              </div>
              <span className="btn-glass shrink-0 px-4 py-2 text-xs">Choose APK</span>
            </label>

            {apkFile && (
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-mint"
                  style={{ width: `${Math.min(100, (apkFile.size / MAX_APK_BYTES) * 100)}%` }}
                />
              </div>
            )}

            <div className="pt-2 border-t border-white/[0.06]">
              <label className="block space-y-1.5">
                <span className="inline-flex items-center gap-1.5 text-xs text-white/55">
                  <LinkIcon className="h-3.5 w-3.5 text-mint" />
                  Or External HTTPS APK URL (free alternative for &gt;50 MB APKs)
                </span>
                <input
                  type="url"
                  value={externalApkUrl}
                  onChange={(e) => setExternalApkUrl(e.target.value)}
                  placeholder="https://github.com/you/app/releases/download/v1.0/app.apk"
                  className="glass-input text-xs"
                />
              </label>
            </div>
          </div>

          {error && (
            <p className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-2.5 text-xs text-[#FF9AAB]">
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <span className="text-xs text-white/40">
              All submissions enter the moderation queue before public listing.
            </span>
            <SplitConfirm
              label="Submit for Review"
              confirmLabel="Submit App"
              doneLabel="Queued"
              icon={<Rocket className="h-4 w-4" />}
              onConfirm={handleSubmit}
              className="max-w-[260px]"
            />
          </div>
        </div>

        {/* Live Card Preview */}
        <aside className="space-y-4 lg:col-span-4">
          <div className="sticky top-24 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-white/40">
              Live Store Preview
            </h2>
            <div className="glass-card rounded-3xl p-5 space-y-4">
              <div className="flex items-start gap-3.5">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-[18px] border border-white/15 bg-black">
                  {iconPreview ? (
                    <img src={iconPreview} alt="Preview" className="h-full w-full object-cover" />
                  ) : (
                    <span className="text-lg font-semibold" style={{ color: accent }}>
                      {(name || "A").charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="truncate text-[15px] font-semibold text-white">
                    {name || "Your App Name"}
                  </div>
                  <div className="text-xs text-white/50">
                    {profile.display_name} · {category}
                  </div>
                </div>
              </div>
              <p className="text-xs leading-relaxed text-white/65">
                {tagline || "Your concise tagline will appear here on Home, Discover, and Search."}
              </p>
              <div className="flex items-center justify-between border-t border-white/[0.06] pt-3 text-[11px] text-white/45">
                <span>v{version || "1.0.0"}</span>
                <span className="rounded-full border border-gold/30 bg-gold/10 px-2 py-0.5 text-gold">
                  Pending Review
                </span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
