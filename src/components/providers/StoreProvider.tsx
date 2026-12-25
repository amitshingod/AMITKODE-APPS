"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import {
  DEMO_APPS,
  DEMO_BUGS,
  DEMO_NOTIFICATIONS,
  DEMO_PENDING_APP,
  DEMO_REVIEWS,
} from "@/lib/seed-data";
import type {
  BugReport,
  BugSeverity,
  BugStatus,
  IslandAlert,
  Profile,
  ReactionType,
  Review,
  StoreApp,
  StoreNotification,
} from "@/lib/types";
import { getClientFingerprint, slugify } from "@/lib/utils";

const DEMO_STORAGE_KEY = "amitkode_store_demo_v1";

interface DemoState {
  apps: StoreApp[];
  reviews: Review[];
  bugs: BugReport[];
  bookmarks: string[];
  notifications: StoreNotification[];
  profile: Profile | null;
  lastActionAt: Record<string, number>;
}

interface SubmitAppPayload {
  name: string;
  tagline: string;
  description: string;
  category: string;
  tags: string[];
  current_version: string;
  package_name?: string;
  min_android: string;
  changelog: string;
  accent_color: string;
  iconFile?: File | null;
  screenshotFiles?: File[];
  apkFile?: File | null;
  external_apk_url?: string;
}

interface StoreContextValue {
  isSupabaseLive: boolean;
  loading: boolean;
  profile: Profile | null;
  apps: StoreApp[]; // approved apps visible to public
  allApps: StoreApp[]; // includes user's own pending/rejected + all for admin
  bookmarks: string[];
  reviews: Review[];
  bugs: BugReport[];
  notifications: StoreNotification[];
  unreadCount: number;
  islandAlert: IslandAlert | null;
  pushIsland: (alert: Omit<IslandAlert, "id">) => string;
  updateIsland: (id: string, patch: Partial<IslandAlert>) => void;
  dismissIsland: () => void;

  // Auth
  sendEmailOtp: (email: string) => Promise<{ ok: boolean; error?: string; demo?: boolean }>;
  verifyEmailOtp: (
    email: string,
    token: string
  ) => Promise<{ ok: boolean; error?: string }>;
  signInWithGoogle: () => Promise<{ ok: boolean; error?: string }>;
  signOut: () => Promise<void>;
  updateProfile: (patch: Partial<Pick<Profile, "display_name" | "username" | "bio" | "website_url" | "is_developer" | "avatar_url">>, avatarFile?: File | null) => Promise<{ ok: boolean; error?: string }>;
  toggleDemoAdminRole: () => void;

  // Apps
  getAppBySlug: (slug: string) => StoreApp | undefined;
  submitApp: (payload: SubmitAppPayload) => Promise<{ ok: boolean; app?: StoreApp; error?: string }>;
  updateApp: (appId: string, patch: Partial<StoreApp>) => Promise<{ ok: boolean; error?: string }>;
  deleteApp: (appId: string) => Promise<{ ok: boolean; error?: string }>;
  publishNewVersion: (appId: string, version: string, changelog: string, apkFile?: File | null, externalUrl?: string) => Promise<{ ok: boolean; error?: string }>;
  approveApp: (appId: string) => Promise<{ ok: boolean; error?: string }>;
  rejectApp: (appId: string, reason: string) => Promise<{ ok: boolean; error?: string }>;
  toggleFeatured: (appId: string) => Promise<{ ok: boolean; error?: string }>;
  recordDownload: (appId: string) => Promise<number>;

  // Engagement
  toggleBookmark: (appId: string) => Promise<void>;
  getAppReviews: (appId: string) => Review[];
  submitReview: (appId: string, rating: number, title: string, body: string) => Promise<{ ok: boolean; error?: string }>;
  toggleReaction: (reviewId: string, reaction: ReactionType) => Promise<void>;
  toggleHelpful: (reviewId: string) => Promise<void>;
  submitBugReport: (payload: {
    app_id: string;
    title: string;
    description: string;
    device_info: string;
    app_version: string;
    severity: BugSeverity;
  }) => Promise<{ ok: boolean; error?: string }>;
  updateBugStatus: (bugId: string, status: BugStatus, note?: string) => Promise<{ ok: boolean; error?: string }>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  refreshData: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function emptyReactions(): Record<ReactionType, number> {
  return { love: 0, fire: 0, star: 0, like: 0, sparkles: 0 };
}

function loadDemoState(): DemoState {
  if (typeof window === "undefined") {
    return {
      apps: [...DEMO_APPS, DEMO_PENDING_APP],
      reviews: DEMO_REVIEWS,
      bugs: DEMO_BUGS,
      bookmarks: ["demo-pulse-focus", "demo-termbox"],
      notifications: DEMO_NOTIFICATIONS,
      profile: null,
      lastActionAt: {},
    };
  }
  try {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DemoState;
      if (Array.isArray(parsed.apps) && parsed.apps.length > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  return {
    apps: [...DEMO_APPS, DEMO_PENDING_APP],
    reviews: DEMO_REVIEWS,
    bugs: DEMO_BUGS,
    bookmarks: ["demo-pulse-focus", "demo-termbox"],
    notifications: DEMO_NOTIFICATIONS,
    profile: null,
    lastActionAt: {},
  };
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read image"));
    reader.readAsDataURL(file);
  });
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const isSupabaseLive = isSupabaseConfigured;
  const supabase = useMemo(() => getSupabaseBrowserClient(), []);

  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [allApps, setAllApps] = useState<StoreApp[]>([...DEMO_APPS, DEMO_PENDING_APP]);
  const [reviews, setReviews] = useState<Review[]>(DEMO_REVIEWS);
  const [bugs, setBugs] = useState<BugReport[]>(DEMO_BUGS);
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const [notifications, setNotifications] = useState<StoreNotification[]>([]);
  const [islandAlert, setIslandAlert] = useState<IslandAlert | null>(null);
  const lastActionRef = useRef<Record<string, number>>({});
  const islandTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const demoHydratedRef = useRef(false);

  const persistDemo = useCallback((next: Partial<DemoState>) => {
    if (isSupabaseLive || typeof window === "undefined") return;
    try {
      const current = loadDemoState();
      const merged: DemoState = {
        ...current,
        ...next,
        lastActionAt: lastActionRef.current,
      };
      window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(merged));
    } catch {
      // quota exceeded fallback — keep in-memory state
    }
  }, [isSupabaseLive]);

  const dismissIsland = useCallback(() => {
    if (islandTimerRef.current) {
      clearTimeout(islandTimerRef.current);
      islandTimerRef.current = null;
    }
    setIslandAlert(null);
  }, []);

  const pushIsland = useCallback((alert: Omit<IslandAlert, "id">): string => {
    const id = `isl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    if (islandTimerRef.current) {
      clearTimeout(islandTimerRef.current);
      islandTimerRef.current = null;
    }
    setIslandAlert({ ...alert, id });
    if (alert.durationMs !== 0) {
      const dur = alert.durationMs ?? 3600;
      islandTimerRef.current = setTimeout(() => {
        setIslandAlert((curr) => (curr?.id === id ? null : curr));
      }, dur);
    }
    return id;
  }, []);

  const updateIsland = useCallback((id: string, patch: Partial<IslandAlert>) => {
    setIslandAlert((curr) => (curr && curr.id === id ? { ...curr, ...patch } : curr));
    if (patch.durationMs && patch.durationMs > 0) {
      if (islandTimerRef.current) clearTimeout(islandTimerRef.current);
      islandTimerRef.current = setTimeout(() => {
        setIslandAlert((curr) => (curr?.id === id ? null : curr));
      }, patch.durationMs);
    }
  }, []);

  const checkCooldown = useCallback((key: string, ms = 1200): boolean => {
    const now = Date.now();
    const prev = lastActionRef.current[key] ?? 0;
    if (now - prev < ms) return false;
    lastActionRef.current[key] = now;
    return true;
  }, []);

  const refreshData = useCallback(async () => {
    if (!isSupabaseLive || !supabase) {
      const demo = loadDemoState();
      setAllApps(demo.apps);
      setReviews(demo.reviews);
      setBugs(demo.bugs);
      setBookmarks(demo.bookmarks);
      setNotifications(demo.notifications);
      setProfile(demo.profile);
      demoHydratedRef.current = true;
      setLoading(false);
      return;
    }

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      let activeProfile: Profile | null = null;
      if (user) {
        const { data: pData } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .maybeSingle();
        if (pData) activeProfile = pData as Profile;
      }
      setProfile(activeProfile);

      const { data: appRows } = await supabase
        .from("apps")
        .select("*, versions:app_versions(*)")
        .order("created_at", { ascending: false });

      if (appRows && appRows.length > 0) {
        setAllApps(
          appRows.map((a) => ({
            ...a,
            tags: Array.isArray(a.tags) ? a.tags : [],
            screenshots: Array.isArray(a.screenshots) ? a.screenshots : [],
            rating_avg: Number(a.rating_avg ?? 0),
            downloads_count: Number(a.downloads_count ?? 0),
            apk_size_bytes: Number(a.apk_size_bytes ?? 0),
          })) as StoreApp[]
        );
      } else {
        setAllApps([]);
      }

      const { data: revRows } = await supabase
        .from("reviews")
        .select("*")
        .order("created_at", { ascending: false });

      const { data: rxRows } = await supabase.from("review_reactions").select("*");
      const { data: hvRows } = await supabase.from("review_helpful_votes").select("*");

      const mappedReviews: Review[] = (revRows ?? []).map((r) => {
        const rxs = (rxRows ?? []).filter((x) => x.review_id === r.id);
        const counts = emptyReactions();
        const mine: ReactionType[] = [];
        for (const x of rxs) {
          const rt = x.reaction as ReactionType;
          if (rt in counts) counts[rt] += 1;
          if (user && x.user_id === user.id) mine.push(rt);
        }
        const hvs = (hvRows ?? []).filter((h) => h.review_id === r.id);
        const userHelpful = Boolean(user && hvs.some((h) => h.user_id === user.id));
        return {
          ...r,
          reactions: counts,
          user_reactions: mine,
          user_helpful: userHelpful,
        } as Review;
      });
      setReviews(mappedReviews);

      if (user) {
        const [{ data: bmRows }, { data: nRows }, { data: bugRows }] = await Promise.all([
          supabase.from("bookmarks").select("app_id").eq("user_id", user.id),
          supabase
            .from("notifications")
            .select("*")
            .eq("user_id", user.id)
            .order("created_at", { ascending: false })
            .limit(50),
          supabase
            .from("bug_reports")
            .select("*, apps(name, slug)")
            .order("created_at", { ascending: false }),
        ]);
        setBookmarks((bmRows ?? []).map((b) => b.app_id as string));
        setNotifications((nRows ?? []) as StoreNotification[]);
        setBugs(
          (bugRows ?? []).map((b) => ({
            ...b,
            app_name: (b.apps as { name?: string } | null)?.name,
            app_slug: (b.apps as { slug?: string } | null)?.slug,
          })) as BugReport[]
        );
      } else {
        setBookmarks([]);
        setNotifications([]);
        setBugs([]);
      }
    } catch (err) {
      console.error("Failed loading store data:", err);
    } finally {
      setLoading(false);
    }
  }, [isSupabaseLive, supabase]);

  useEffect(() => {
    refreshData();
    if (!isSupabaseLive || !supabase) return;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      refreshData();
    });
    return () => {
      subscription.unsubscribe();
    };
  }, [isSupabaseLive, supabase, refreshData]);

  // Keep approved apps list sorted cleanly
  const apps = useMemo(
    () => allApps.filter((a) => a.status === "approved"),
    [allApps]
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.is_read).length,
    [notifications]
  );

  const getAppBySlug = useCallback(
    (slug: string) => allApps.find((a) => a.slug === slug),
    [allApps]
  );

  // ---------------- AUTH ----------------
  const sendEmailOtp = useCallback(
    async (email: string) => {
      const clean = email.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
        return { ok: false, error: "Please enter a valid email address." };
      }
      if (!isSupabaseLive || !supabase) {
        pushIsland({
          title: "Demo OTP Ready",
          subtitle: "Preview mode — enter any 4 digits",
          tone: "mint",
        });
        return { ok: true, demo: true };
      }
      const { error } = await supabase.auth.signInWithOtp({
        email: clean,
        options: {
          shouldCreateUser: true,
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) return { ok: false, error: error.message };
      pushIsland({
        title: "Code Sent",
        subtitle: `Check ${clean} inbox`,
        tone: "mint",
      });
      return { ok: true };
    },
    [isSupabaseLive, supabase, pushIsland]
  );

  const verifyEmailOtp = useCallback(
    async (email: string, token: string) => {
      const cleanEmail = email.trim().toLowerCase();
      const cleanToken = token.replace(/\D/g, "");
      if (!isSupabaseLive || !supabase) {
        const displayName = cleanEmail.split("@")[0].replace(/[._-]/g, " ");
        const prettyName = displayName.replace(/\b\w/g, (c) => c.toUpperCase());
        const demoProfile: Profile = {
          id: "demo-user-local",
          email: cleanEmail,
          username: slugify(displayName) || "community_dev",
          display_name: prettyName || "Community Dev",
          bio: "Indie Android creator exploring AMITKODE Store (Demo Preview).",
          role: "developer",
          is_developer: true,
          developer_badge: "Community Creator",
          created_at: new Date().toISOString(),
        };
        setProfile(demoProfile);
        persistDemo({ profile: demoProfile });
        pushIsland({
          title: "Signed In (Demo)",
          subtitle: prettyName,
          tone: "mint",
        });
        return { ok: true };
      }
      const { error } = await supabase.auth.verifyOtp({
        email: cleanEmail,
        token: cleanToken,
        type: "email",
      });
      if (error) return { ok: false, error: error.message };
      await refreshData();
      pushIsland({
        title: "Verified & Signed In",
        subtitle: cleanEmail,
        tone: "mint",
      });
      return { ok: true };
    },
    [isSupabaseLive, supabase, persistDemo, pushIsland, refreshData]
  );

  const signInWithGoogle = useCallback(async () => {
    if (!isSupabaseLive || !supabase) {
      pushIsland({
        title: "Google OAuth Needs Supabase",
        subtitle: "Add env keys to enable live Google login",
        tone: "gold",
        durationMs: 4500,
      });
      return {
        ok: false,
        error: "Google OAuth requires live Supabase credentials in .env.local. Use Email OTP demo mode to preview every screen now.",
      };
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  }, [isSupabaseLive, supabase, pushIsland]);

  const signOut = useCallback(async () => {
    if (isSupabaseLive && supabase) {
      await supabase.auth.signOut();
      setProfile(null);
      setBookmarks([]);
      setNotifications([]);
    } else {
      setProfile(null);
      persistDemo({ profile: null });
    }
    pushIsland({ title: "Signed Out", tone: "neutral" });
  }, [isSupabaseLive, supabase, persistDemo, pushIsland]);

  const updateProfile = useCallback(
    async (
      patch: Partial<
        Pick<
          Profile,
          "display_name" | "username" | "bio" | "website_url" | "is_developer" | "avatar_url"
        >
      >,
      avatarFile?: File | null
    ) => {
      if (!profile) return { ok: false, error: "Sign in first." };
      let avatarUrl = patch.avatar_url ?? profile.avatar_url;

      if (!isSupabaseLive || !supabase) {
        if (avatarFile) {
          avatarUrl = await fileToDataUrl(avatarFile);
        }
        const updated: Profile = {
          ...profile,
          ...patch,
          avatar_url: avatarUrl,
          developer_badge:
            patch.is_developer ?? profile.is_developer
              ? profile.developer_badge || "Community Creator"
              : null,
        };
        setProfile(updated);
        persistDemo({ profile: updated });
        pushIsland({ title: "Profile Updated", tone: "mint" });
        return { ok: true };
      }

      if (avatarFile) {
        const ext = avatarFile.name.split(".").pop() || "png";
        const path = `${profile.id}/avatar-${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from("app-icons")
          .upload(path, avatarFile, { upsert: true });
        if (upErr) return { ok: false, error: upErr.message };
        const { data: pub } = supabase.storage.from("app-icons").getPublicUrl(path);
        avatarUrl = pub.publicUrl;
      }

      const { error } = await supabase
        .from("profiles")
        .update({
          display_name: patch.display_name ?? profile.display_name,
          username: patch.username ?? profile.username,
          bio: patch.bio ?? profile.bio,
          website_url: patch.website_url ?? profile.website_url,
          is_developer: patch.is_developer ?? profile.is_developer,
          avatar_url: avatarUrl,
        })
        .eq("id", profile.id);
      if (error) return { ok: false, error: error.message };
      await refreshData();
      pushIsland({ title: "Profile Saved", tone: "mint" });
      return { ok: true };
    },
    [profile, isSupabaseLive, supabase, persistDemo, pushIsland, refreshData]
  );

  const toggleDemoAdminRole = useCallback(() => {
    if (isSupabaseLive) return;
    if (!profile) {
      const adminProfile: Profile = {
        id: "demo-admin-local",
        email: "admin@amitkode.dev",
        username: "amitkode_admin",
        display_name: "Amit (Demo Admin)",
        bio: "Store moderator preview account.",
        role: "admin",
        is_developer: true,
        developer_badge: "Store Founder",
        created_at: new Date().toISOString(),
      };
      setProfile(adminProfile);
      persistDemo({ profile: adminProfile });
      pushIsland({ title: "Admin Preview Active", subtitle: "Local demo only", tone: "mint" });
      return;
    }
    const nextRole = profile.role === "admin" ? "developer" : "admin";
    const updated: Profile = { ...profile, role: nextRole };
    setProfile(updated);
    persistDemo({ profile: updated });
    pushIsland({
      title: nextRole === "admin" ? "Admin Preview Enabled" : "Developer Mode",
      tone: nextRole === "admin" ? "mint" : "neutral",
    });
  }, [isSupabaseLive, profile, persistDemo, pushIsland]);

  // ---------------- APPS ----------------
  const submitApp = useCallback(
    async (payload: SubmitAppPayload) => {
      if (!profile) return { ok: false, error: "Please sign in before publishing an app." };
      if (!checkCooldown("submit_app", 2500)) {
        return { ok: false, error: "Please wait a moment before submitting again." };
      }

      const baseSlug = slugify(payload.name) || `app-${Date.now()}`;
      const uniqueSlug = allApps.some((a) => a.slug === baseSlug)
        ? `${baseSlug}-${Math.random().toString(36).slice(2, 5)}`
        : baseSlug;

      if (!isSupabaseLive || !supabase) {
        const iconUrl = payload.iconFile ? await fileToDataUrl(payload.iconFile) : null;
        const shotUrls = payload.screenshotFiles
          ? await Promise.all(payload.screenshotFiles.map(fileToDataUrl))
          : [];
        const newApp: StoreApp = {
          id: `demo-app-${Date.now()}`,
          owner_id: profile.id,
          developer_name: profile.display_name,
          slug: uniqueSlug,
          name: payload.name.trim(),
          tagline: payload.tagline.trim(),
          description: payload.description.trim(),
          category: payload.category,
          tags: payload.tags,
          icon_url: iconUrl,
          screenshots: shotUrls,
          current_version: payload.current_version.trim(),
          package_name: payload.package_name?.trim() || `dev.community.${uniqueSlug}`,
          min_android: payload.min_android,
          apk_url: null,
          apk_size_bytes: payload.apkFile?.size ?? 0,
          external_apk_url: payload.external_apk_url?.trim() || null,
          changelog: payload.changelog.trim() || "Initial community release.",
          status: "pending",
          is_featured: false,
          is_demo: true,
          downloads_count: 0,
          rating_avg: 0,
          rating_count: 0,
          accent_color: payload.accent_color,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          versions: [
            {
              id: `v-${Date.now()}`,
              app_id: "",
              version: payload.current_version.trim(),
              changelog: payload.changelog.trim() || "Initial release.",
              apk_size_bytes: payload.apkFile?.size ?? 0,
              external_apk_url: payload.external_apk_url?.trim() || null,
              created_at: new Date().toISOString(),
            },
          ],
        };
        const nextApps = [newApp, ...allApps];
        const nextNotifs: StoreNotification[] = [
          {
            id: `n-${Date.now()}`,
            user_id: profile.id,
            type: "new_version",
            title: "Submitted for Review",
            message: `${newApp.name} v${newApp.current_version} is queued in the Admin Panel.`,
            app_id: newApp.id,
            app_slug: newApp.slug,
            is_read: false,
            created_at: new Date().toISOString(),
          },
          ...notifications,
        ];
        setAllApps(nextApps);
        setNotifications(nextNotifs);
        persistDemo({ apps: nextApps, notifications: nextNotifs });
        pushIsland({
          title: "Sent to Review Queue",
          subtitle: `${newApp.name} · Pending`,
          tone: "mint",
          kind: "approval",
        });
        return { ok: true, app: newApp };
      }

      try {
        let iconUrl: string | null = null;
        if (payload.iconFile) {
          const ext = payload.iconFile.name.split(".").pop() || "png";
          const path = `${profile.id}/${uniqueSlug}-icon-${Date.now()}.${ext}`;
          const { error: iErr } = await supabase.storage.from("app-icons").upload(path, payload.iconFile);
          if (iErr) return { ok: false, error: `Icon upload failed: ${iErr.message}` };
          iconUrl = supabase.storage.from("app-icons").getPublicUrl(path).data.publicUrl;
        }

        const screenshotUrls: string[] = [];
        for (const [idx, file] of (payload.screenshotFiles ?? []).entries()) {
          const ext = file.name.split(".").pop() || "png";
          const path = `${profile.id}/${uniqueSlug}-shot-${idx}-${Date.now()}.${ext}`;
          const { error: sErr } = await supabase.storage.from("app-screenshots").upload(path, file);
          if (sErr) return { ok: false, error: `Screenshot upload failed: ${sErr.message}` };
          screenshotUrls.push(
            supabase.storage.from("app-screenshots").getPublicUrl(path).data.publicUrl
          );
        }

        let apkUrl: string | null = null;
        let apkPath: string | null = null;
        let apkSize = 0;
        if (payload.apkFile) {
          apkPath = `${profile.id}/${uniqueSlug}-v${slugify(payload.current_version)}-${Date.now()}.apk`;
          const { error: aErr } = await supabase.storage
            .from("app-apks")
            .upload(apkPath, payload.apkFile, {
              contentType: "application/vnd.android.package-archive",
            });
          if (aErr) return { ok: false, error: `APK upload failed: ${aErr.message}` };
          apkUrl = supabase.storage.from("app-apks").getPublicUrl(apkPath).data.publicUrl;
          apkSize = payload.apkFile.size;
        }

        const { data: inserted, error } = await supabase
          .from("apps")
          .insert({
            owner_id: profile.id,
            developer_name: profile.display_name,
            slug: uniqueSlug,
            name: payload.name.trim(),
            tagline: payload.tagline.trim(),
            description: payload.description.trim(),
            category: payload.category,
            tags: payload.tags,
            icon_url: iconUrl,
            screenshots: screenshotUrls,
            current_version: payload.current_version.trim(),
            package_name: payload.package_name?.trim() || null,
            min_android: payload.min_android,
            apk_url: apkUrl,
            apk_storage_path: apkPath,
            apk_size_bytes: apkSize,
            external_apk_url: payload.external_apk_url?.trim() || null,
            changelog: payload.changelog.trim() || "Initial release.",
            accent_color: payload.accent_color,
            status: "pending",
          })
          .select()
          .single();

        if (error) return { ok: false, error: error.message };

        await supabase.from("app_versions").insert({
          app_id: inserted.id,
          version: payload.current_version.trim(),
          changelog: payload.changelog.trim() || "Initial release.",
          apk_url: apkUrl,
          apk_storage_path: apkPath,
          apk_size_bytes: apkSize,
          external_apk_url: payload.external_apk_url?.trim() || null,
        });

        await refreshData();
        pushIsland({
          title: "Submitted for Approval",
          subtitle: payload.name,
          tone: "mint",
          kind: "approval",
        });
        return { ok: true, app: inserted as StoreApp };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : "Upload failed" };
      }
    },
    [profile, allApps, notifications, isSupabaseLive, supabase, checkCooldown, persistDemo, pushIsland, refreshData]
  );

  const updateApp = useCallback(
    async (appId: string, patch: Partial<StoreApp>) => {
      if (!isSupabaseLive || !supabase) {
        const nextApps = allApps.map((a) =>
          a.id === appId ? { ...a, ...patch, updated_at: new Date().toISOString() } : a
        );
        setAllApps(nextApps);
        persistDemo({ apps: nextApps });
        pushIsland({ title: "App Updated", tone: "mint" });
        return { ok: true };
      }
      const { error } = await supabase
        .from("apps")
        .update({
          name: patch.name,
          tagline: patch.tagline,
          description: patch.description,
          category: patch.category,
          tags: patch.tags,
          changelog: patch.changelog,
          external_apk_url: patch.external_apk_url,
          accent_color: patch.accent_color,
        })
        .eq("id", appId);
      if (error) return { ok: false, error: error.message };
      await refreshData();
      pushIsland({ title: "Changes Saved", tone: "mint" });
      return { ok: true };
    },
    [allApps, isSupabaseLive, supabase, persistDemo, pushIsland, refreshData]
  );

  const deleteApp = useCallback(
    async (appId: string) => {
      if (!isSupabaseLive || !supabase) {
        const nextApps = allApps.filter((a) => a.id !== appId);
        setAllApps(nextApps);
        persistDemo({ apps: nextApps });
        pushIsland({ title: "App Deleted", tone: "danger" });
        return { ok: true };
      }
      const { error } = await supabase.from("apps").delete().eq("id", appId);
      if (error) return { ok: false, error: error.message };
      await refreshData();
      pushIsland({ title: "App Removed", tone: "danger" });
      return { ok: true };
    },
    [allApps, isSupabaseLive, supabase, persistDemo, pushIsland, refreshData]
  );

  const publishNewVersion = useCallback(
    async (
      appId: string,
      version: string,
      changelog: string,
      apkFile?: File | null,
      externalUrl?: string
    ) => {
      const target = allApps.find((a) => a.id === appId);
      if (!target || !profile) return { ok: false, error: "Unauthorized" };

      if (!isSupabaseLive || !supabase) {
        const newVer = {
          id: `v-${Date.now()}`,
          app_id: appId,
          version: version.trim(),
          changelog: changelog.trim(),
          apk_size_bytes: apkFile?.size ?? target.apk_size_bytes,
          external_apk_url: externalUrl?.trim() || null,
          created_at: new Date().toISOString(),
        };
        const nextApps = allApps.map((a) =>
          a.id === appId
            ? {
                ...a,
                current_version: version.trim(),
                changelog: changelog.trim(),
                apk_size_bytes: newVer.apk_size_bytes,
                external_apk_url: externalUrl?.trim() || a.external_apk_url,
                updated_at: new Date().toISOString(),
                versions: [newVer, ...(a.versions ?? [])],
              }
            : a
        );
        const nextNotifs: StoreNotification[] = [
          {
            id: `n-${Date.now()}`,
            user_id: profile.id,
            type: "new_version",
            title: `${target.name} v${version.trim()}`,
            message: changelog.trim() || "New version published.",
            app_id: appId,
            app_slug: target.slug,
            is_read: false,
            created_at: new Date().toISOString(),
          },
          ...notifications,
        ];
        setAllApps(nextApps);
        setNotifications(nextNotifs);
        persistDemo({ apps: nextApps, notifications: nextNotifs });
        pushIsland({
          title: `Released v${version.trim()}`,
          subtitle: target.name,
          tone: "mint",
          kind: "version",
        });
        return { ok: true };
      }

      let apkUrl = target.apk_url ?? null;
      let apkPath = target.apk_storage_path ?? null;
      let apkSize = target.apk_size_bytes;
      if (apkFile) {
        apkPath = `${profile.id}/${target.slug}-v${slugify(version)}-${Date.now()}.apk`;
        const { error: uErr } = await supabase.storage.from("app-apks").upload(apkPath, apkFile, {
          contentType: "application/vnd.android.package-archive",
        });
        if (uErr) return { ok: false, error: uErr.message };
        apkUrl = supabase.storage.from("app-apks").getPublicUrl(apkPath).data.publicUrl;
        apkSize = apkFile.size;
      }

      const { error: vErr } = await supabase.from("app_versions").insert({
        app_id: appId,
        version: version.trim(),
        changelog: changelog.trim(),
        apk_url: apkUrl,
        apk_storage_path: apkPath,
        apk_size_bytes: apkSize,
        external_apk_url: externalUrl?.trim() || null,
      });
      if (vErr) return { ok: false, error: vErr.message };

      await supabase
        .from("apps")
        .update({
          current_version: version.trim(),
          changelog: changelog.trim(),
          apk_url: apkUrl,
          apk_storage_path: apkPath,
          apk_size_bytes: apkSize,
          external_apk_url: externalUrl?.trim() || target.external_apk_url,
        })
        .eq("id", appId);

      await refreshData();
      pushIsland({
        title: `Published v${version.trim()}`,
        subtitle: target.name,
        tone: "mint",
        kind: "version",
      });
      return { ok: true };
    },
    [allApps, profile, notifications, isSupabaseLive, supabase, persistDemo, pushIsland, refreshData]
  );

  const approveApp = useCallback(
    async (appId: string) => {
      const target = allApps.find((a) => a.id === appId);
      if (!isSupabaseLive || !supabase) {
        const nextApps = allApps.map((a) =>
          a.id === appId
            ? { ...a, status: "approved" as const, rejection_reason: null, published_at: new Date().toISOString() }
            : a
        );
        const nextNotifs: StoreNotification[] = target
          ? [
              {
                id: `n-${Date.now()}`,
                user_id: profile?.id ?? "demo-user",
                type: "app_approved",
                title: "App Approved",
                message: `${target.name} is now live in the Community App Store.`,
                app_id: target.id,
                app_slug: target.slug,
                is_read: false,
                created_at: new Date().toISOString(),
              },
              ...notifications,
            ]
          : notifications;
        setAllApps(nextApps);
        setNotifications(nextNotifs);
        persistDemo({ apps: nextApps, notifications: nextNotifs });
        pushIsland({ title: "Approved & Live", subtitle: target?.name, tone: "mint", kind: "approval" });
        return { ok: true };
      }
      const { error } = await supabase
        .from("apps")
        .update({ status: "approved", rejection_reason: null })
        .eq("id", appId);
      if (error) return { ok: false, error: error.message };
      await refreshData();
      pushIsland({ title: "App Approved", subtitle: target?.name, tone: "mint", kind: "approval" });
      return { ok: true };
    },
    [allApps, profile, notifications, isSupabaseLive, supabase, persistDemo, pushIsland, refreshData]
  );

  const rejectApp = useCallback(
    async (appId: string, reason: string) => {
      const target = allApps.find((a) => a.id === appId);
      if (!isSupabaseLive || !supabase) {
        const nextApps = allApps.map((a) =>
          a.id === appId ? { ...a, status: "rejected" as const, rejection_reason: reason.trim() } : a
        );
        setAllApps(nextApps);
        persistDemo({ apps: nextApps });
        pushIsland({ title: "App Rejected", subtitle: target?.name, tone: "danger" });
        return { ok: true };
      }
      const { error } = await supabase
        .from("apps")
        .update({ status: "rejected", rejection_reason: reason.trim() })
        .eq("id", appId);
      if (error) return { ok: false, error: error.message };
      await refreshData();
      pushIsland({ title: "App Rejected", subtitle: target?.name, tone: "danger" });
      return { ok: true };
    },
    [allApps, isSupabaseLive, supabase, persistDemo, pushIsland, refreshData]
  );

  const toggleFeatured = useCallback(
    async (appId: string) => {
      const target = allApps.find((a) => a.id === appId);
      if (!target) return { ok: false, error: "Not found" };
      const nextVal = !target.is_featured;
      if (!isSupabaseLive || !supabase) {
        const nextApps = allApps.map((a) =>
          a.id === appId ? { ...a, is_featured: nextVal } : a
        );
        setAllApps(nextApps);
        persistDemo({ apps: nextApps });
        pushIsland({
          title: nextVal ? "Featured on Home" : "Removed from Featured",
          subtitle: target.name,
          tone: nextVal ? "gold" : "neutral",
        });
        return { ok: true };
      }
      const { error } = await supabase.from("apps").update({ is_featured: nextVal }).eq("id", appId);
      if (error) return { ok: false, error: error.message };
      await refreshData();
      pushIsland({
        title: nextVal ? "Featured Updated" : "Unfeatured",
        subtitle: target.name,
        tone: "gold",
      });
      return { ok: true };
    },
    [allApps, isSupabaseLive, supabase, persistDemo, pushIsland, refreshData]
  );

  const recordDownload = useCallback(
    async (appId: string): Promise<number> => {
      const current = allApps.find((a) => a.id === appId)?.downloads_count ?? 0;
      if (!isSupabaseLive || !supabase) {
        if (!checkCooldown(`dl_${appId}`, 5000)) return current;
        const nextCount = current + 1;
        const nextApps = allApps.map((a) =>
          a.id === appId ? { ...a, downloads_count: nextCount } : a
        );
        setAllApps(nextApps);
        persistDemo({ apps: nextApps });
        return nextCount;
      }
      const fp = getClientFingerprint();
      const { data, error } = await supabase.rpc("increment_download", {
        p_app_id: appId,
        p_client_hash: fp,
      });
      if (error) return current;
      const count = Number(data ?? current + 1);
      setAllApps((prev) => prev.map((a) => (a.id === appId ? { ...a, downloads_count: count } : a)));
      return count;
    },
    [allApps, isSupabaseLive, supabase, checkCooldown, persistDemo]
  );

  // ---------------- ENGAGEMENT ----------------
  const toggleBookmark = useCallback(
    async (appId: string) => {
      const exists = bookmarks.includes(appId);
      const next = exists ? bookmarks.filter((id) => id !== appId) : [...bookmarks, appId];
      if (!isSupabaseLive || !supabase) {
        setBookmarks(next);
        persistDemo({ bookmarks: next });
        pushIsland({
          title: exists ? "Removed Bookmark" : "Saved to Bookmarks",
          tone: exists ? "neutral" : "mint",
          durationMs: 2200,
        });
        return;
      }
      if (!profile) {
        pushIsland({ title: "Sign in to bookmark apps", tone: "gold" });
        return;
      }
      setBookmarks(next);
      if (exists) {
        await supabase.from("bookmarks").delete().eq("user_id", profile.id).eq("app_id", appId);
      } else {
        await supabase.from("bookmarks").insert({ user_id: profile.id, app_id: appId });
      }
      pushIsland({
        title: exists ? "Removed Bookmark" : "Saved to Bookmarks",
        tone: exists ? "neutral" : "mint",
        durationMs: 2200,
      });
    },
    [bookmarks, profile, isSupabaseLive, supabase, persistDemo, pushIsland]
  );

  const getAppReviews = useCallback(
    (appId: string) => reviews.filter((r) => r.app_id === appId),
    [reviews]
  );

  const submitReview = useCallback(
    async (appId: string, rating: number, title: string, body: string) => {
      if (!profile) return { ok: false, error: "Sign in to post a review." };
      if (!checkCooldown(`rev_${appId}`, 1500)) {
        return { ok: false, error: "Please wait before updating your review." };
      }
      if (!isSupabaseLive || !supabase) {
        const newRev: Review = {
          id: `rev-${Date.now()}`,
          app_id: appId,
          user_id: profile.id,
          author_name: profile.display_name,
          rating: Math.max(1, Math.min(5, Math.round(rating))),
          title: title.trim(),
          body: body.trim(),
          helpful_count: 0,
          is_demo: true,
          created_at: new Date().toISOString(),
          reactions: emptyReactions(),
          user_reactions: [],
        };
        const others = reviews.filter((r) => !(r.app_id === appId && r.user_id === profile.id));
        const nextReviews = [newRev, ...others];
        const appRevs = nextReviews.filter((r) => r.app_id === appId);
        const avg = appRevs.reduce((acc, r) => acc + r.rating, 0) / Math.max(1, appRevs.length);
        const nextApps = allApps.map((a) =>
          a.id === appId
            ? { ...a, rating_avg: Number(avg.toFixed(1)), rating_count: Math.max(a.rating_count, appRevs.length) }
            : a
        );
        setReviews(nextReviews);
        setAllApps(nextApps);
        persistDemo({ reviews: nextReviews, apps: nextApps });
        pushIsland({ title: "Review Posted", subtitle: `${newRev.rating}.0 stars`, tone: "gold" });
        return { ok: true };
      }
      const { error } = await supabase.from("reviews").upsert(
        {
          app_id: appId,
          user_id: profile.id,
          author_name: profile.display_name,
          rating: Math.max(1, Math.min(5, Math.round(rating))),
          title: title.trim(),
          body: body.trim(),
        },
        { onConflict: "app_id,user_id" }
      );
      if (error) return { ok: false, error: error.message };
      await refreshData();
      pushIsland({ title: "Review Saved", tone: "gold" });
      return { ok: true };
    },
    [profile, reviews, allApps, isSupabaseLive, supabase, checkCooldown, persistDemo, pushIsland, refreshData]
  );

  const toggleReaction = useCallback(
    async (reviewId: string, reaction: ReactionType) => {
      if (!isSupabaseLive || !supabase) {
        const nextReviews = reviews.map((r) => {
          if (r.id !== reviewId) return r;
          const counts = { ...(r.reactions ?? emptyReactions()) };
          const mine = new Set(r.user_reactions ?? []);
          if (mine.has(reaction)) {
            mine.delete(reaction);
            counts[reaction] = Math.max(0, (counts[reaction] ?? 0) - 1);
          } else {
            mine.add(reaction);
            counts[reaction] = (counts[reaction] ?? 0) + 1;
          }
          return { ...r, reactions: counts, user_reactions: Array.from(mine) };
        });
        setReviews(nextReviews);
        persistDemo({ reviews: nextReviews });
        return;
      }
      if (!profile) {
        pushIsland({ title: "Sign in to react", tone: "gold" });
        return;
      }
      const target = reviews.find((r) => r.id === reviewId);
      const hasIt = target?.user_reactions?.includes(reaction);
      if (hasIt) {
        await supabase
          .from("review_reactions")
          .delete()
          .eq("review_id", reviewId)
          .eq("user_id", profile.id)
          .eq("reaction", reaction);
      } else {
        await supabase
          .from("review_reactions")
          .insert({ review_id: reviewId, user_id: profile.id, reaction });
      }
      await refreshData();
    },
    [reviews, profile, isSupabaseLive, supabase, persistDemo, pushIsland, refreshData]
  );

  const toggleHelpful = useCallback(
    async (reviewId: string) => {
      if (!isSupabaseLive || !supabase) {
        const nextReviews = reviews.map((r) => {
          if (r.id !== reviewId) return r;
          const voted = Boolean(r.user_helpful);
          return {
            ...r,
            user_helpful: !voted,
            helpful_count: Math.max(0, r.helpful_count + (voted ? -1 : 1)),
          };
        });
        setReviews(nextReviews);
        persistDemo({ reviews: nextReviews });
        return;
      }
      if (!profile) {
        pushIsland({ title: "Sign in to vote helpful", tone: "gold" });
        return;
      }
      const target = reviews.find((r) => r.id === reviewId);
      if (target?.user_helpful) {
        await supabase
          .from("review_helpful_votes")
          .delete()
          .eq("review_id", reviewId)
          .eq("user_id", profile.id);
      } else {
        await supabase
          .from("review_helpful_votes")
          .insert({ review_id: reviewId, user_id: profile.id });
      }
      await refreshData();
    },
    [reviews, profile, isSupabaseLive, supabase, persistDemo, pushIsland, refreshData]
  );

  const submitBugReport = useCallback(
    async (payload: {
      app_id: string;
      title: string;
      description: string;
      device_info: string;
      app_version: string;
      severity: BugSeverity;
    }) => {
      if (!profile) return { ok: false, error: "Sign in to report a bug." };
      if (!checkCooldown("bug_report", 2000)) {
        return { ok: false, error: "Please wait a second before submitting another report." };
      }
      const target = allApps.find((a) => a.id === payload.app_id);
      if (!isSupabaseLive || !supabase) {
        const newBug: BugReport = {
          id: `bug-${Date.now()}`,
          app_id: payload.app_id,
          app_name: target?.name,
          app_slug: target?.slug,
          reporter_id: profile.id,
          reporter_name: profile.display_name,
          title: payload.title.trim(),
          description: payload.description.trim(),
          device_info: payload.device_info.trim() || "Unknown Android Device",
          app_version: payload.app_version || target?.current_version || "1.0.0",
          severity: payload.severity,
          status: "open",
          is_demo: true,
          created_at: new Date().toISOString(),
        };
        const nextBugs = [newBug, ...bugs];
        setBugs(nextBugs);
        persistDemo({ bugs: nextBugs });
        pushIsland({ title: "Bug Report Sent", subtitle: target?.name, tone: "sky" });
        return { ok: true };
      }
      const { error } = await supabase.from("bug_reports").insert({
        ...payload,
        reporter_id: profile.id,
        reporter_name: profile.display_name,
      });
      if (error) return { ok: false, error: error.message };
      await refreshData();
      pushIsland({ title: "Bug Report Submitted", subtitle: target?.name, tone: "sky" });
      return { ok: true };
    },
    [profile, allApps, bugs, isSupabaseLive, supabase, checkCooldown, persistDemo, pushIsland, refreshData]
  );

  const updateBugStatus = useCallback(
    async (bugId: string, status: BugStatus, note?: string) => {
      if (!isSupabaseLive || !supabase) {
        const nextBugs = bugs.map((b) =>
          b.id === bugId ? { ...b, status, developer_note: note ?? b.developer_note } : b
        );
        setBugs(nextBugs);
        persistDemo({ bugs: nextBugs });
        pushIsland({
          title: status === "fixed" ? "Marked as Fixed" : "Reopened Bug",
          tone: status === "fixed" ? "mint" : "gold",
        });
        return { ok: true };
      }
      const { error } = await supabase
        .from("bug_reports")
        .update({ status, developer_note: note })
        .eq("id", bugId);
      if (error) return { ok: false, error: error.message };
      await refreshData();
      pushIsland({
        title: status === "fixed" ? "Bug Marked Fixed" : "Bug Reopened",
        tone: status === "fixed" ? "mint" : "gold",
      });
      return { ok: true };
    },
    [bugs, isSupabaseLive, supabase, persistDemo, pushIsland, refreshData]
  );

  const markNotificationRead = useCallback(
    async (id: string) => {
      const next = notifications.map((n) => (n.id === id ? { ...n, is_read: true } : n));
      setNotifications(next);
      if (!isSupabaseLive || !supabase) {
        persistDemo({ notifications: next });
        return;
      }
      await supabase.from("notifications").update({ is_read: true }).eq("id", id);
    },
    [notifications, isSupabaseLive, supabase, persistDemo]
  );

  const markAllNotificationsRead = useCallback(async () => {
    const next = notifications.map((n) => ({ ...n, is_read: true }));
    setNotifications(next);
    if (!isSupabaseLive || !supabase) {
      persistDemo({ notifications: next });
      return;
    }
    if (profile) {
      await supabase.from("notifications").update({ is_read: true }).eq("user_id", profile.id);
    }
    pushIsland({ title: "All Caught Up", tone: "mint", durationMs: 2200 });
  }, [notifications, profile, isSupabaseLive, supabase, persistDemo, pushIsland]);

  const value: StoreContextValue = {
    isSupabaseLive,
    loading,
    profile,
    apps,
    allApps,
    bookmarks,
    reviews,
    bugs,
    notifications,
    unreadCount,
    islandAlert,
    pushIsland,
    updateIsland,
    dismissIsland,
    sendEmailOtp,
    verifyEmailOtp,
    signInWithGoogle,
    signOut,
    updateProfile,
    toggleDemoAdminRole,
    getAppBySlug,
    submitApp,
    updateApp,
    deleteApp,
    publishNewVersion,
    approveApp,
    rejectApp,
    toggleFeatured,
    recordDownload,
    toggleBookmark,
    getAppReviews,
    submitReview,
    toggleReaction,
    toggleHelpful,
    submitBugReport,
    updateBugStatus,
    markNotificationRead,
    markAllNotificationsRead,
    refreshData,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
