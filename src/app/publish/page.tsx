"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, ImagePlus, Link as LinkIcon, Rocket, Upload, X } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { SplitConfirm } from "@/components/interactions/SplitConfirm";
import { EmptyState } from "@/components/ui/EmptyState";
import { ACCENT_SWATCHES, APP_CATEGORIES, MAX_SCREENSHOTS_COUNT } from "@/lib/constants";
import { cn, isValidHttpsUrl, validateImageFile } from "@/lib/utils";

export default function PublishPage() {
  const { profile, submitApp } = useStore();

  const [name, setName] = useState("");
  const [tagline, setTagline] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<string>("Productivity");
  const [version, setVersion] = useState("1.0.0");
  const [packageName, setPackageName] = useState("");
  const [minAndroid, setMinAndroid] = useState("9.0");
  const [tagsRaw, setTagsRaw] = useState("");
  const [changelog, setChangelog] = useState("Initial release.");
  const [accent, setAccent] = useState<string>(ACCENT_SWATCHES[0]);
  const [apkUrl, setApkUrl] = useState("");
  const [apkSizeMb, setApkSizeMb] = useState("");

  const [iconFile, setIconFile] = useState<File | null>(null);
  const [iconPreview, setIconPreview] = useState<string | null>(null);
  const [screenshots, setScreenshots] = useState<File[]>([]);
  const [shotPreviews, setShotPreviews] = useState<string[]>([]);

  const [error, setError] = useState<string | null>(null);
  const [submittedApp, setSubmittedApp] = useState<{ slug: string; status: string } | null>(null);

  if (!profile) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <EmptyState
          title="Sign in to publish an app"
          description="Sign in with your Google account to submit a real Android app to AMITKODE Store."
          actionLabel="Sign in with Google"
          actionHref="/login"
        />
      </div>
    );
  }

  if (submittedApp) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <div className="glass-card flex flex-col items-center rounded-[32px] p-10 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full border border-mint/40 bg-mint/15 text-mint shadow-mint">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h1 className="mt-5 text-2xl font-semibold text-white">
            {submittedApp.status === "approved" ? "Published Live!" : "Submitted for Review"}
          </h1>
          <p className="mt-2 max-w-md text-sm text-white/60">
            {submittedApp.status === "approved"
              ? "Your app is now live in the real Firestore catalog and visible to everyone."
              : "Your app is saved in Firestore and queued for admin approval."}
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            {submittedApp.status === "approved" && (
              <Link href={`/apps/${submittedApp.slug}`} className="btn-mint">
                View Live Listing
              </Link>
            )}
            <Link href="/dashboard" className="btn-glass">
              Open Dashboard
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
    if (!apkUrl.trim() || !isValidHttpsUrl(apkUrl)) {
      setError("Provide a real https:// APK download link (e.g. GitHub Releases).");
      throw new Error("validation");
    }
    const sizeNum = parseFloat(apkSizeMb);
    const apkSizeBytes = Number.isFinite(sizeNum) && sizeNum > 0 ? Math.round(sizeNum * 1024 * 1024) : 0;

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
      apkUrl: apkUrl.trim(),
      apkSizeBytes,
    });
    if (!res.ok || !res.app) {
      setError(res.error || "Submission failed.");
      throw new Error("failed");
    }
    setSubmittedApp({ slug: res.app.slug, status: res.app.status });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8 pb-10">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-mint">
          Creator Studio
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-white">
          Publish a Real Android App
        </h1>
        <p className="mt-1 text-sm text-white/50">
          Icons &amp; screenshots are compressed and saved directly in Firestore. Host your .APK free forever on GitHub Releases (up to 2 GB, ₹0) and paste the HTTPS download URL.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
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
              <span className="mt-0.5 text-[10.5px] text-white/40">Auto-compressed WebP</span>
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
              <span className="mt-0.5 text-[10.5px] text-white/40">Auto-compressed WebP</span>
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

          <div className="space-y-3 rounded-2xl border border-white/10 bg-black/35 p-4">
            <label className="block space-y-1.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white/80">
                <LinkIcon className="h-3.5 w-3.5 text-mint" />
                Real HTTPS APK Download URL * (e.g. GitHub Releases)
              </span>
              <input
                type="url"
                value={apkUrl}
                onChange={(e) => setApkUrl(e.target.value)}
                placeholder="https://github.com/you/app/releases/download/v1.0/app.apk"
                className="glass-input text-xs"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs text-white/55">APK Size in MB (optional)</span>
              <input
                type="number"
                step="0.1"
                min="0"
                value={apkSizeMb}
                onChange={(e) => setApkSizeMb(e.target.value)}
                placeholder="e.g. 14.2"
                className="glass-input text-xs tabular-nums"
              />
            </label>
          </div>

          {error && (
            <p className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-2.5 text-xs text-[#FF9AAB]">
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <span className="text-xs text-white/40">
              {profile.role === "admin"
                ? "Admin submissions publish live immediately."
                : "Submissions enter the admin approval queue before public listing."}
            </span>
            <SplitConfirm
              label="Publish App"
              confirmLabel="Submit"
              doneLabel="Saved"
              icon={<Rocket className="h-4 w-4" />}
              onConfirm={handleSubmit}
              className="max-w-[240px]"
            />
          </div>
        </div>

        <aside className="space-y-4 lg:col-span-4">
          <div className="sticky top-24 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-white/40">
              Live Card Preview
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
                {tagline || "Your concise tagline will appear on Home, Discover, and Search."}
              </p>
              <div className="flex items-center justify-between border-t border-white/[0.06] pt-3 text-[11px] text-white/45">
                <span>v{version || "1.0.0"}</span>
                <span className="rounded-full border border-mint/30 bg-mint/10 px-2 py-0.5 text-mint">
                  {profile.role === "admin" ? "Live" : "Pending"}
                </span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
