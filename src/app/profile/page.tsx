"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Award, Camera, LayoutDashboard, LogOut, Save, ShieldCheck } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { EmptyState } from "@/components/ui/EmptyState";
import { validateImageFile } from "@/lib/utils";

export default function ProfilePage() {
  const { profile, updateProfile, signOut, bookmarks, allApps } = useStore();

  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [website, setWebsite] = useState("");
  const [isDev, setIsDev] = useState(false);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.display_name);
    setUsername(profile.username);
    setBio(profile.bio || "");
    setWebsite(profile.website_url || "");
    setIsDev(profile.is_developer);
    setAvatarPreview(profile.avatar_url || null);
  }, [profile]);

  if (!profile) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <EmptyState
          title="Your Community Profile"
          description="Sign in to customize your developer badge, avatar, bio, and sync bookmarks across devices."
          actionLabel="Sign in with OTP"
          actionHref="/login"
        />
      </div>
    );
  }

  const publishedCount = allApps.filter((a) => a.owner_id === profile.id).length;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setSaving(true);
    const res = await updateProfile(
      {
        display_name: displayName.trim() || profile.display_name,
        username: username.trim().toLowerCase(),
        bio: bio.trim(),
        website_url: website.trim(),
        is_developer: isDev,
      },
      avatarFile
    );
    setSaving(false);
    if (!res.ok) setErr(res.error || "Could not update profile.");
  };

  return (
    <div className="mx-auto max-w-3xl space-y-8 pb-10">
      <div className="glass-card flex flex-col gap-5 rounded-[32px] p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <label className="group relative h-20 w-20 shrink-0 cursor-pointer overflow-hidden rounded-full border border-mint/40 bg-mint/10">
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const v = validateImageFile(f, "icon");
                if (v) {
                  setErr(v);
                  return;
                }
                setAvatarFile(f);
                setAvatarPreview(URL.createObjectURL(f));
              }}
            />
            {avatarPreview ? (
              <img src={avatarPreview} alt="Avatar" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-2xl font-semibold text-mint">
                {profile.display_name.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="absolute inset-0 flex items-center justify-center bg-black/55 opacity-0 transition-opacity group-hover:opacity-100">
              <Camera className="h-5 w-5 text-white" />
            </div>
          </label>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold text-white">{profile.display_name}</h1>
              {profile.is_developer && (
                <span className="inline-flex items-center gap-1 rounded-full border border-mint/35 bg-mint/12 px-2.5 py-0.5 text-[11px] font-semibold text-mint">
                  <Award className="h-3 w-3" />
                  {profile.developer_badge || "Developer"}
                </span>
              )}
              {profile.role === "admin" && (
                <span className="inline-flex items-center gap-1 rounded-full border border-gold/35 bg-gold/12 px-2.5 py-0.5 text-[11px] font-semibold text-gold">
                  <ShieldCheck className="h-3 w-3" />
                  Admin
                </span>
              )}
            </div>
            <p className="text-xs text-white/45">
              @{profile.username} · {publishedCount} apps · {bookmarks.length} saved
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link href="/dashboard" className="btn-glass h-10 px-4 text-xs">
            <LayoutDashboard className="h-3.5 w-3.5 text-mint" /> Dashboard
          </Link>
          <button type="button" onClick={signOut} className="btn-danger h-10 px-4 text-xs">
            <LogOut className="h-3.5 w-3.5" /> Sign Out
          </button>
        </div>
      </div>

      <form onSubmit={handleSave} className="glass-card space-y-5 rounded-[32px] p-6 sm:p-8">
        <h2 className="text-lg font-semibold text-white">Edit Profile</h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1.5">
            <span className="text-xs text-white/60">Display Name</span>
            <input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="glass-input"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs text-white/60">Username</span>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="glass-input font-mono text-xs"
            />
          </label>
        </div>

        <label className="block space-y-1.5">
          <span className="text-xs text-white/60">Bio</span>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            maxLength={400}
            className="glass-input resize-none"
            placeholder="Tell the community what you build or test..."
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs text-white/60">Website / GitHub URL</span>
          <input
            type="url"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            placeholder="https://github.com/you"
            className="glass-input"
          />
        </label>

        <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3">
          <div>
            <div className="text-sm font-medium text-white">Show Developer Badge</div>
            <div className="text-xs text-white/45">
              Display your creator badge on reviews and published listings.
            </div>
          </div>
          <input
            type="checkbox"
            checked={isDev}
            onChange={(e) => setIsDev(e.target.checked)}
            className="h-5 w-5 accent-[#2EE59D]"
          />
        </label>

        {err && <p className="text-xs text-[#FF9AAB]">{err}</p>}

        <button type="submit" disabled={saving} className="btn-mint h-11 px-6">
          <Save className="h-4 w-4" />
          <span>{saving ? "Saving..." : "Save Profile"}</span>
        </button>
      </form>
    </div>
  );
}
