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
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from "firebase/auth";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from "firebase/firestore";
import {
  ADMIN_EMAIL,
  getFirebaseAuth,
  getFirebaseDb,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from "@/lib/firebase";
import type {
  AppVersion,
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
import { compressImageToDataUrl, slugify } from "@/lib/utils";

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
  apkUrl: string;
  apkSizeBytes: number;
}

interface StoreContextValue {
  loading: boolean;
  firebaseUser: User | null;
  profile: Profile | null;
  authError: string | null;
  apps: StoreApp[];
  allApps: StoreApp[];
  bookmarks: string[];
  reviews: Review[];
  bugs: BugReport[];
  notifications: StoreNotification[];
  unreadCount: number;
  islandAlert: IslandAlert | null;
  pushIsland: (alert: Omit<IslandAlert, "id">) => string;
  updateIsland: (id: string, patch: Partial<IslandAlert>) => void;
  dismissIsland: () => void;

  // Auth (real Firebase Auth Google Sign-In)
  signInWithGoogle: () => Promise<{ ok: boolean; error?: string }>;
  signOut: () => Promise<void>;
  updateProfile: (
    patch: Partial<
      Pick<
        Profile,
        "display_name" | "username" | "bio" | "website_url" | "is_developer" | "avatar_url"
      >
    >,
    avatarFile?: File | null
  ) => Promise<{ ok: boolean; error?: string }>;

  // Apps
  getAppBySlug: (slug: string) => StoreApp | undefined;
  submitApp: (payload: SubmitAppPayload) => Promise<{ ok: boolean; app?: StoreApp; error?: string }>;
  updateApp: (appId: string, patch: Partial<StoreApp>) => Promise<{ ok: boolean; error?: string }>;
  deleteApp: (appId: string) => Promise<{ ok: boolean; error?: string }>;
  publishNewVersion: (
    appId: string,
    version: string,
    changelog: string,
    apkUrl: string,
    apkSizeBytes: number
  ) => Promise<{ ok: boolean; error?: string }>;
  approveApp: (appId: string) => Promise<{ ok: boolean; error?: string }>;
  rejectApp: (appId: string, reason: string) => Promise<{ ok: boolean; error?: string }>;
  toggleFeatured: (appId: string) => Promise<{ ok: boolean; error?: string }>;
  recordDownload: (appId: string) => Promise<void>;

  // Engagement
  toggleBookmark: (appId: string) => Promise<void>;
  getAppReviews: (appId: string) => Review[];
  submitReview: (
    appId: string,
    rating: number,
    title: string,
    body: string
  ) => Promise<{ ok: boolean; error?: string }>;
  toggleReaction: (reviewId: string, appId: string, reaction: ReactionType) => Promise<void>;
  toggleHelpful: (reviewId: string, appId: string) => Promise<void>;
  submitBugReport: (payload: {
    app_id: string;
    title: string;
    description: string;
    device_info: string;
    app_version: string;
    severity: BugSeverity;
  }) => Promise<{ ok: boolean; error?: string }>;
  updateBugStatus: (
    bugId: string,
    status: BugStatus,
    note?: string
  ) => Promise<{ ok: boolean; error?: string }>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  refreshData: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function emptyReactions(): Record<ReactionType, number> {
  return { love: 0, fire: 0, star: 0, like: 0, sparkles: 0 };
}

function isAdminUser(u: User | null): boolean {
  return Boolean(u && u.emailVerified && u.email === ADMIN_EMAIL);
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const [publicAppsRaw, setPublicAppsRaw] = useState<Record<string, unknown>[]>([]);
  const [ownAppsRaw, setOwnAppsRaw] = useState<Record<string, unknown>[]>([]);
  const [adminAppsRaw, setAdminAppsRaw] = useState<Record<string, unknown>[]>([]);
  const [versionsRaw, setVersionsRaw] = useState<AppVersion[]>([]);
  const [reviewsRaw, setReviewsRaw] = useState<Record<string, unknown>[]>([]);
  const [reactionsRaw, setReactionsRaw] = useState<Record<string, unknown>[]>([]);
  const [helpfulRaw, setHelpfulRaw] = useState<Record<string, unknown>[]>([]);
  const [downloadsRaw, setDownloadsRaw] = useState<Record<string, unknown>[]>([]);
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const [bugs, setBugs] = useState<BugReport[]>([]);
  const [notifications, setNotifications] = useState<StoreNotification[]>([]);
  const [islandAlert, setIslandAlert] = useState<IslandAlert | null>(null);

  const islandTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastActionRef = useRef<Record<string, number>>({});

  const dismissIsland = useCallback(() => {
    if (islandTimerRef.current) {
      clearTimeout(islandTimerRef.current);
      islandTimerRef.current = null;
    }
    setIslandAlert(null);
  }, []);

  const pushIsland = useCallback((alert: Omit<IslandAlert, "id">): string => {
    const id = `isl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    if (islandTimerRef.current) clearTimeout(islandTimerRef.current);
    setIslandAlert({ ...alert, id });
    if (alert.durationMs !== 0) {
      islandTimerRef.current = setTimeout(() => {
        setIslandAlert((curr) => (curr?.id === id ? null : curr));
      }, alert.durationMs ?? 3600);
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

  // Ensure signed-in user has profile docs in users/{uid} & users_private/{uid}
  const syncUserProfile = useCallback(async (user: User): Promise<Profile | null> => {
    const db = getFirebaseDb();
    const userRef = doc(db, "users", user.uid);
    const privRef = doc(db, "users_private", user.uid);

    try {
      const snap = await getDoc(userRef);
      const nowIso = new Date().toISOString();

      if (!snap.exists()) {
        const baseName = user.displayName || user.email?.split("@")[0] || "Community Member";
        const baseSlug = slugify(baseName.replace(/\s+/g, "_")).replace(/-/g, "_") || "member";
        const username = `${baseSlug.slice(0, 22)}_${user.uid.slice(0, 5).toLowerCase()}`;
        const initialRole: Profile["role"] = isAdminUser(user) ? "admin" : "user";

        const newDoc = {
          uid: user.uid,
          username,
          displayName: baseName.slice(0, 80),
          photoURL: user.photoURL || "",
          bio: "",
          websiteUrl: "",
          isDeveloper: isAdminUser(user),
          developerBadge: isAdminUser(user) ? "Store Founder" : "",
          role: initialRole,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        await setDoc(userRef, newDoc);

        if (user.email && user.emailVerified) {
          await setDoc(privRef, {
            uid: user.uid,
            email: user.email,
            createdAt: nowIso,
          });
        }

        return {
          id: user.uid,
          email: user.email,
          username: newDoc.username,
          display_name: newDoc.displayName,
          avatar_url: newDoc.photoURL || null,
          bio: newDoc.bio,
          role: initialRole,
          is_developer: newDoc.isDeveloper,
          developer_badge: newDoc.developerBadge || null,
          website_url: newDoc.websiteUrl || null,
          created_at: newDoc.createdAt,
        };
      }

      const d = snap.data();
      const effectiveRole = isAdminUser(user) ? "admin" : (d.role as Profile["role"]) || "user";
      return {
        id: user.uid,
        email: user.email,
        username: String(d.username || "member"),
        display_name: String(d.displayName || user.displayName || "Community Member"),
        avatar_url: d.photoURL ? String(d.photoURL) : user.photoURL || null,
        bio: String(d.bio || ""),
        role: effectiveRole,
        is_developer: Boolean(d.isDeveloper || isAdminUser(user)),
        developer_badge: d.developerBadge ? String(d.developerBadge) : null,
        website_url: d.websiteUrl ? String(d.websiteUrl) : null,
        created_at: String(d.createdAt || nowIso),
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
    }
  }, []);

  // Load public approved catalog + engagement aggregates
  const loadPublicCatalog = useCallback(async () => {
    const db = getFirebaseDb();
    try {
      const [appsSnap, revSnap, rxSnap, hvSnap, dlSnap, verSnap] = await Promise.all([
        getDocs(query(collection(db, "apps"), where("status", "==", "approved"))),
        getDocs(collection(db, "reviews")),
        getDocs(collection(db, "reviewReactions")),
        getDocs(collection(db, "reviewHelpful")),
        getDocs(collection(db, "downloads")),
        getDocs(query(collection(db, "appVersions"), where("appStatus", "==", "approved"))),
      ]);

      setPublicAppsRaw(appsSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setReviewsRaw(revSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setReactionsRaw(rxSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setHelpfulRaw(hvSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setDownloadsRaw(dlSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setVersionsRaw(
        verSnap.docs.map((d) => {
          const x = d.data();
          return {
            id: d.id,
            app_id: String(x.appId || ""),
            owner_id: String(x.ownerId || ""),
            version: String(x.version || ""),
            changelog: String(x.changelog || ""),
            apk_url: x.apkUrl ? String(x.apkUrl) : null,
            apk_size_bytes: Number(x.apkSizeBytes || 0),
            created_at: String(x.createdAt || new Date().toISOString()),
          };
        })
      );
    } catch (err) {
      console.error("Error loading public catalog:", err);
    }
  }, []);

  const refreshData = useCallback(async () => {
    await loadPublicCatalog();
    const auth = getFirebaseAuth();
    const user = auth.currentUser;
    if (!user) return;
    const db = getFirebaseDb();
    try {
      const p = await syncUserProfile(user);
      setProfile(p);

      const ownSnap = await getDocs(
        query(collection(db, "apps"), where("ownerId", "==", user.uid))
      );
      setOwnAppsRaw(ownSnap.docs.map((d) => ({ id: d.id, ...d.data() })));

      if (isAdminUser(user)) {
        const allSnap = await getDocs(collection(db, "apps"));
        setAdminAppsRaw(allSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }
    } catch (err) {
      console.error("Refresh user data error:", err);
    }
  }, [loadPublicCatalog, syncUserProfile]);

  // Subscribe to Auth state & scoped realtime Firestore listeners
  useEffect(() => {
    const auth = getFirebaseAuth();
    const db = getFirebaseDb();
    const unsubs: Unsubscribe[] = [];

    loadPublicCatalog().finally(() => setLoading(false));

    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      // Clear previous scoped listeners
      while (unsubs.length > 0) {
        const fn = unsubs.pop();
        fn?.();
      }

      setFirebaseUser(user);
      if (!user) {
        setProfile(null);
        setOwnAppsRaw([]);
        setAdminAppsRaw([]);
        setBookmarks([]);
        setBugs([]);
        setNotifications([]);
        return;
      }

      try {
        const p = await syncUserProfile(user);
        setProfile(p);
      } catch (err) {
        console.error("Profile sync failed:", err);
      }

      // User's own apps (pending, approved, rejected)
      unsubs.push(
        onSnapshot(
          query(collection(db, "apps"), where("ownerId", "==", user.uid)),
          (snap) => setOwnAppsRaw(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
          (err) => handleFirestoreError(err, OperationType.LIST, "apps")
        )
      );

      // Bookmarks
      unsubs.push(
        onSnapshot(
          query(collection(db, "bookmarks"), where("userId", "==", user.uid)),
          (snap) => setBookmarks(snap.docs.map((d) => String(d.data().appId))),
          (err) => handleFirestoreError(err, OperationType.LIST, "bookmarks")
        )
      );

      // Notifications
      unsubs.push(
        onSnapshot(
          query(collection(db, "notifications"), where("userId", "==", user.uid)),
          (snap) => {
            const list = snap.docs
              .map((d) => {
                const x = d.data();
                return {
                  id: d.id,
                  user_id: String(x.userId || ""),
                  type: x.type as StoreNotification["type"],
                  title: String(x.title || ""),
                  message: String(x.message || ""),
                  app_id: x.appId ? String(x.appId) : null,
                  app_slug: x.appSlug ? String(x.appSlug) : null,
                  is_read: Boolean(x.isRead),
                  created_at: String(x.createdAt || new Date().toISOString()),
                };
              })
              .sort((a, b) => b.created_at.localeCompare(a.created_at));
            setNotifications(list);
          },
          (err) => handleFirestoreError(err, OperationType.LIST, "notifications")
        )
      );

      // Bugs: admin sees all; regular users see bugs on their own apps + bugs they reported
      if (isAdminUser(user)) {
        unsubs.push(
          onSnapshot(
            collection(db, "apps"),
            (snap) => setAdminAppsRaw(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
            (err) => handleFirestoreError(err, OperationType.LIST, "apps")
          )
        );
        unsubs.push(
          onSnapshot(
            collection(db, "bugReports"),
            (snap) => {
              const list = snap.docs
                .map((d) => mapBug(d.id, d.data()))
                .sort((a, b) => b.created_at.localeCompare(a.created_at));
              setBugs(list);
            },
            (err) => handleFirestoreError(err, OperationType.LIST, "bugReports")
          )
        );
      } else {
        unsubs.push(
          onSnapshot(
            query(collection(db, "bugReports"), where("appOwnerId", "==", user.uid)),
            (snap) => {
              const ownerBugs = snap.docs.map((d) => mapBug(d.id, d.data()));
              setBugs((prev) => {
                const map = new Map<string, BugReport>();
                for (const b of prev) if (b.reporter_id === user.uid) map.set(b.id, b);
                for (const b of ownerBugs) map.set(b.id, b);
                return Array.from(map.values()).sort((a, b) => b.created_at.localeCompare(a.created_at));
              });
            },
            (err) => handleFirestoreError(err, OperationType.LIST, "bugReports")
          )
        );
        unsubs.push(
          onSnapshot(
            query(collection(db, "bugReports"), where("reporterId", "==", user.uid)),
            (snap) => {
              const repBugs = snap.docs.map((d) => mapBug(d.id, d.data()));
              setBugs((prev) => {
                const map = new Map<string, BugReport>();
                for (const b of prev) if (b.app_owner_id === user.uid) map.set(b.id, b);
                for (const b of repBugs) map.set(b.id, b);
                return Array.from(map.values()).sort((a, b) => b.created_at.localeCompare(a.created_at));
              });
            },
            (err) => handleFirestoreError(err, OperationType.LIST, "bugReports")
          )
        );
      }
    });

    return () => {
      unsubAuth();
      while (unsubs.length > 0) unsubs.pop()?.();
    };
  }, [loadPublicCatalog, syncUserProfile]);

  // Compute enriched real StoreApp records with live rating & download aggregates
  const allApps = useMemo<StoreApp[]>(() => {
    const merged = new Map<string, Record<string, unknown>>();
    for (const a of publicAppsRaw) merged.set(String(a.id), a);
    for (const a of ownAppsRaw) merged.set(String(a.id), a);
    for (const a of adminAppsRaw) merged.set(String(a.id), a);

    return Array.from(merged.values())
      .map((a) => {
        const id = String(a.id);
        const appRevs = reviewsRaw.filter((r) => String(r.appId) === id);
        const ratingCount = appRevs.length;
        const ratingAvg =
          ratingCount > 0
            ? Number(
                (
                  appRevs.reduce((s, r) => s + Number(r.rating || 0), 0) / ratingCount
                ).toFixed(1)
              )
            : 0;
        const dlCount = downloadsRaw.filter((d) => String(d.appId) === id).length;
        const vers = versionsRaw
          .filter((v) => v.app_id === id)
          .sort((x, y) => y.created_at.localeCompare(x.created_at));

        return {
          id,
          owner_id: String(a.ownerId || ""),
          developer_name: String(a.developerName || "Developer"),
          slug: String(a.slug || id),
          name: String(a.name || "Untitled"),
          tagline: String(a.tagline || ""),
          description: String(a.description || ""),
          category: String(a.category || "Utilities"),
          tags: Array.isArray(a.tags) ? a.tags.map(String) : [],
          icon_url: a.iconUrl ? String(a.iconUrl) : null,
          screenshots: Array.isArray(a.screenshots) ? a.screenshots.map(String) : [],
          current_version: String(a.currentVersion || "1.0.0"),
          package_name: a.packageName ? String(a.packageName) : null,
          min_android: String(a.minAndroid || "9.0"),
          apk_url: a.apkUrl ? String(a.apkUrl) : null,
          apk_size_bytes: Number(a.apkSizeBytes || 0),
          changelog: String(a.changelog || ""),
          status: (a.status as StoreApp["status"]) || "pending",
          rejection_reason: a.rejectionReason ? String(a.rejectionReason) : null,
          is_featured: Boolean(a.isFeatured),
          downloads_count: dlCount,
          rating_avg: ratingAvg,
          rating_count: ratingCount,
          accent_color: String(a.accentColor || "#2EE59D"),
          created_at: String(a.createdAt || new Date().toISOString()),
          updated_at: String(a.updatedAt || new Date().toISOString()),
          published_at: a.publishedAt ? String(a.publishedAt) : null,
          versions: vers,
        } satisfies StoreApp;
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }, [publicAppsRaw, ownAppsRaw, adminAppsRaw, reviewsRaw, downloadsRaw, versionsRaw]);

  const apps = useMemo(() => allApps.filter((a) => a.status === "approved"), [allApps]);

  const reviews = useMemo<Review[]>(() => {
    const uid = firebaseUser?.uid;
    return reviewsRaw
      .map((r) => {
        const rid = String(r.id);
        const counts = emptyReactions();
        const mine: ReactionType[] = [];
        for (const rx of reactionsRaw) {
          if (String(rx.reviewId) !== rid) continue;
          const t = String(rx.reaction) as ReactionType;
          if (t in counts) counts[t] += 1;
          if (uid && String(rx.userId) === uid) mine.push(t);
        }
        const hvs = helpfulRaw.filter((h) => String(h.reviewId) === rid);
        const userHelpful = Boolean(uid && hvs.some((h) => String(h.userId) === uid));
        return {
          id: rid,
          app_id: String(r.appId || ""),
          user_id: String(r.userId || ""),
          author_name: String(r.authorName || "User"),
          rating: Number(r.rating || 5),
          title: String(r.title || ""),
          body: String(r.body || ""),
          helpful_count: hvs.length,
          created_at: String(r.createdAt || new Date().toISOString()),
          updated_at: String(r.updatedAt || new Date().toISOString()),
          reactions: counts,
          user_reactions: mine,
          user_helpful: userHelpful,
        };
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }, [reviewsRaw, reactionsRaw, helpfulRaw, firebaseUser]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.is_read).length,
    [notifications]
  );

  const getAppBySlug = useCallback(
    (slug: string) => allApps.find((a) => a.slug === slug),
    [allApps]
  );

  // ---------------- AUTH ----------------
  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    if (typeof window !== "undefined" && window.location.hostname === "127.0.0.1") {
      const next = new URL(window.location.href);
      next.hostname = "localhost";
      window.location.replace(next.toString());
      return { ok: false, error: "Redirecting to localhost for Google Sign-In..." };
    }
    try {
      const auth = getFirebaseAuth();
      const cred = await signInWithPopup(auth, googleProvider);
      const p = await syncUserProfile(cred.user);
      setProfile(p);
      pushIsland({
        title: "Signed In",
        subtitle: p?.display_name || cred.user.email || "",
        tone: "mint",
      });
      return { ok: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Google Sign-In failed.";
      setAuthError(msg);
      pushIsland({ title: "Sign-In Cancelled", subtitle: "Try again in browser", tone: "danger" });
      return { ok: false, error: msg };
    }
  }, [syncUserProfile, pushIsland]);

  const signOut = useCallback(async () => {
    await firebaseSignOut(getFirebaseAuth());
    setProfile(null);
    setBookmarks([]);
    setNotifications([]);
    pushIsland({ title: "Signed Out", tone: "neutral" });
  }, [pushIsland]);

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
      const auth = getFirebaseAuth();
      const user = auth.currentUser;
      if (!user || !profile) return { ok: false, error: "Sign in first." };

      try {
        let photoURL = patch.avatar_url ?? profile.avatar_url ?? "";
        if (avatarFile) {
          photoURL = await compressImageToDataUrl(avatarFile, 256, 256, 0.8);
        }
        const nowIso = new Date().toISOString();
        const username = (patch.username ?? profile.username)
          .toLowerCase()
          .replace(/[^a-z0-9_.-]/g, "")
          .slice(0, 36);
        if (username.length < 3) {
          return { ok: false, error: "Username must be at least 3 valid characters." };
        }
        await updateDoc(doc(getFirebaseDb(), "users", user.uid), {
          displayName: (patch.display_name ?? profile.display_name).slice(0, 80),
          username,
          bio: (patch.bio ?? profile.bio).slice(0, 400),
          websiteUrl: (patch.website_url ?? profile.website_url ?? "").slice(0, 512),
          isDeveloper: Boolean(patch.is_developer ?? profile.is_developer),
          photoURL,
          updatedAt: nowIso,
        });
        const updated = await syncUserProfile(user);
        setProfile(updated);
        pushIsland({ title: "Profile Updated", tone: "mint" });
        return { ok: true };
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Could not update profile.";
        return { ok: false, error: msg };
      }
    },
    [profile, syncUserProfile, pushIsland]
  );

  // ---------------- APPS ----------------
  const submitApp = useCallback(
    async (payload: SubmitAppPayload) => {
      const user = getFirebaseAuth().currentUser;
      if (!user || !profile) return { ok: false, error: "Please sign in with Google first." };
      if (!checkCooldown("submit_app", 2000)) {
        return { ok: false, error: "Please wait a moment before submitting again." };
      }

      const db = getFirebaseDb();
      const baseSlug = slugify(payload.name) || `app-${Date.now()}`;
      const uniqueSlug = allApps.some((a) => a.slug === baseSlug)
        ? `${baseSlug}-${Math.random().toString(36).slice(2, 5)}`
        : baseSlug;

      try {
        let iconUrl = "";
        if (payload.iconFile) {
          iconUrl = await compressImageToDataUrl(payload.iconFile, 256, 256, 0.72);
        }
        const screenshots: string[] = [];
        for (const f of (payload.screenshotFiles ?? []).slice(0, 6)) {
          const data = await compressImageToDataUrl(f, 420, 746, 0.65);
          screenshots.push(data);
        }

        const nowIso = new Date().toISOString();
        const isAutoApprove = isAdminUser(user);
        const docPayload = {
          ownerId: user.uid,
          developerName: profile.display_name.slice(0, 80),
          slug: uniqueSlug,
          name: payload.name.trim().slice(0, 60),
          tagline: payload.tagline.trim().slice(0, 120),
          description: payload.description.trim().slice(0, 5000),
          category: payload.category,
          tags: payload.tags.slice(0, 10),
          iconUrl,
          screenshots,
          currentVersion: payload.current_version.trim().slice(0, 24),
          packageName: (payload.package_name || "").trim().slice(0, 120),
          minAndroid: payload.min_android,
          apkUrl: payload.apkUrl.trim().slice(0, 2048),
          apkSizeBytes: Math.max(0, Math.round(Number(payload.apkSizeBytes || 0))),
          changelog: (payload.changelog.trim() || "Initial release.").slice(0, 2000),
          status: isAutoApprove ? "approved" : "pending",
          rejectionReason: "",
          isFeatured: false,
          accentColor: payload.accent_color,
          createdAt: nowIso,
          updatedAt: nowIso,
          publishedAt: isAutoApprove ? nowIso : "",
        };

        const ref = await addDoc(collection(db, "apps"), docPayload);

        await addDoc(collection(db, "appVersions"), {
          appId: ref.id,
          ownerId: user.uid,
          appStatus: docPayload.status,
          version: docPayload.currentVersion,
          changelog: docPayload.changelog,
          apkUrl: docPayload.apkUrl,
          apkSizeBytes: docPayload.apkSizeBytes,
          createdAt: nowIso,
        });

        await refreshData();
        pushIsland({
          title: isAutoApprove ? "App Published Live!" : "Submitted for Review",
          subtitle: docPayload.name,
          tone: "mint",
          kind: "approval",
        });

        const created: StoreApp = {
          id: ref.id,
          owner_id: user.uid,
          developer_name: docPayload.developerName,
          slug: docPayload.slug,
          name: docPayload.name,
          tagline: docPayload.tagline,
          description: docPayload.description,
          category: docPayload.category,
          tags: docPayload.tags,
          icon_url: docPayload.iconUrl || null,
          screenshots: docPayload.screenshots,
          current_version: docPayload.currentVersion,
          package_name: docPayload.packageName || null,
          min_android: docPayload.minAndroid,
          apk_url: docPayload.apkUrl || null,
          apk_size_bytes: docPayload.apkSizeBytes,
          changelog: docPayload.changelog,
          status: docPayload.status as StoreApp["status"],
          is_featured: false,
          downloads_count: 0,
          rating_avg: 0,
          rating_count: 0,
          accent_color: docPayload.accentColor,
          created_at: nowIso,
          updated_at: nowIso,
          published_at: docPayload.publishedAt || null,
        };
        return { ok: true, app: created };
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Submission failed.";
        return { ok: false, error: msg };
      }
    },
    [profile, allApps, checkCooldown, refreshData, pushIsland]
  );

  const updateApp = useCallback(
    async (appId: string, patch: Partial<StoreApp>) => {
      try {
        const target = allApps.find((a) => a.id === appId);
        if (!target) return { ok: false, error: "App not found" };
        await updateDoc(doc(getFirebaseDb(), "apps", appId), {
          tagline: (patch.tagline ?? target.tagline).slice(0, 120),
          changelog: (patch.changelog ?? target.changelog).slice(0, 2000),
          updatedAt: new Date().toISOString(),
        });
        await refreshData();
        pushIsland({ title: "Changes Saved", tone: "mint" });
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : "Update failed." };
      }
    },
    [allApps, refreshData, pushIsland]
  );

  const deleteApp = useCallback(
    async (appId: string) => {
      try {
        await deleteDoc(doc(getFirebaseDb(), "apps", appId));
        await refreshData();
        pushIsland({ title: "App Deleted", tone: "danger" });
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : "Delete failed." };
      }
    },
    [refreshData, pushIsland]
  );

  const publishNewVersion = useCallback(
    async (
      appId: string,
      version: string,
      changelog: string,
      apkUrl: string,
      apkSizeBytes: number
    ) => {
      const user = getFirebaseAuth().currentUser;
      const target = allApps.find((a) => a.id === appId);
      if (!user || !target) return { ok: false, error: "Unauthorized" };
      const nowIso = new Date().toISOString();
      const db = getFirebaseDb();
      const nextStatus = isAdminUser(user) ? "approved" : "pending";
      const safeSize = Math.max(0, Math.round(Number(apkSizeBytes || target.apk_size_bytes || 0)));
      const safeApkUrl = (apkUrl || target.apk_url || "").trim().slice(0, 2048);
      try {
        await addDoc(collection(db, "appVersions"), {
          appId,
          ownerId: user.uid,
          appStatus: nextStatus,
          version: version.trim().slice(0, 24),
          changelog: changelog.trim().slice(0, 2000),
          apkUrl: safeApkUrl,
          apkSizeBytes: safeSize,
          createdAt: nowIso,
        });
        await updateDoc(doc(db, "apps", appId), {
          currentVersion: version.trim().slice(0, 24),
          changelog: changelog.trim().slice(0, 2000),
          apkUrl: safeApkUrl,
          apkSizeBytes: safeSize,
          status: nextStatus,
          updatedAt: nowIso,
        });
        await refreshData();
        pushIsland({
          title:
            nextStatus === "approved"
              ? `Released v${version.trim()}`
              : `v${version.trim()} Sent for Review`,
          subtitle: target.name,
          tone: "mint",
          kind: "version",
        });
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : "Release failed." };
      }
    },
    [allApps, refreshData, pushIsland]
  );

  const approveApp = useCallback(
    async (appId: string) => {
      const target = allApps.find((a) => a.id === appId);
      if (!target) return { ok: false, error: "Not found" };
      const nowIso = new Date().toISOString();
      const db = getFirebaseDb();
      try {
        await updateDoc(doc(db, "apps", appId), {
          status: "approved",
          rejectionReason: "",
          publishedAt: nowIso,
          updatedAt: nowIso,
        });
        const vSnap = await getDocs(
          query(collection(db, "appVersions"), where("appId", "==", appId))
        );
        await Promise.all(
          vSnap.docs.map((vd) => updateDoc(vd.ref, { appStatus: "approved" }))
        );
        await addDoc(collection(db, "notifications"), {
          userId: target.owner_id,
          type: "app_approved",
          title: "App Approved",
          message: `${target.name} is now live in AMITKODE Store.`,
          appId: target.id,
          appSlug: target.slug,
          isRead: false,
          createdAt: nowIso,
        });
        await refreshData();
        pushIsland({ title: "Approved & Live", subtitle: target.name, tone: "mint", kind: "approval" });
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : "Approve failed." };
      }
    },
    [allApps, refreshData, pushIsland]
  );

  const rejectApp = useCallback(
    async (appId: string, reason: string) => {
      const target = allApps.find((a) => a.id === appId);
      if (!target) return { ok: false, error: "Not found" };
      const nowIso = new Date().toISOString();
      const db = getFirebaseDb();
      try {
        await updateDoc(doc(db, "apps", appId), {
          status: "rejected",
          rejectionReason: reason.trim().slice(0, 500),
          updatedAt: nowIso,
        });
        const vSnap = await getDocs(
          query(collection(db, "appVersions"), where("appId", "==", appId))
        );
        await Promise.all(
          vSnap.docs.map((vd) => updateDoc(vd.ref, { appStatus: "rejected" }))
        );
        await addDoc(collection(db, "notifications"), {
          userId: target.owner_id,
          type: "app_rejected",
          title: "Review Update Required",
          message: `${target.name} was rejected: ${reason.trim().slice(0, 200)}`,
          appId: target.id,
          appSlug: target.slug,
          isRead: false,
          createdAt: nowIso,
        });
        await refreshData();
        pushIsland({ title: "App Rejected", subtitle: target.name, tone: "danger" });
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : "Reject failed." };
      }
    },
    [allApps, refreshData, pushIsland]
  );

  const toggleFeatured = useCallback(
    async (appId: string) => {
      const target = allApps.find((a) => a.id === appId);
      if (!target) return { ok: false, error: "Not found" };
      try {
        const nextVal = !target.is_featured;
        await updateDoc(doc(getFirebaseDb(), "apps", appId), {
          isFeatured: nextVal,
          updatedAt: new Date().toISOString(),
        });
        await refreshData();
        pushIsland({
          title: nextVal ? "Featured on Home" : "Unfeatured",
          subtitle: target.name,
          tone: "gold",
        });
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : "Update failed." };
      }
    },
    [allApps, refreshData, pushIsland]
  );

  const recordDownload = useCallback(async (appId: string) => {
    const user = getFirebaseAuth().currentUser;
    if (!user) return;
    const dlId = `${appId}_${user.uid}`;
    try {
      await setDoc(doc(getFirebaseDb(), "downloads", dlId), {
        appId,
        userId: user.uid,
        createdAt: new Date().toISOString(),
      });
      await loadPublicCatalog();
    } catch {
      // already recorded or safe non-blocking
    }
  }, [loadPublicCatalog]);

  // ---------------- ENGAGEMENT ----------------
  const toggleBookmark = useCallback(
    async (appId: string) => {
      const user = getFirebaseAuth().currentUser;
      if (!user) {
        pushIsland({ title: "Sign in to bookmark apps", tone: "gold" });
        return;
      }
      const bmId = `${user.uid}_${appId}`;
      const exists = bookmarks.includes(appId);
      try {
        if (exists) {
          await deleteDoc(doc(getFirebaseDb(), "bookmarks", bmId));
        } else {
          await setDoc(doc(getFirebaseDb(), "bookmarks", bmId), {
            userId: user.uid,
            appId,
            createdAt: new Date().toISOString(),
          });
        }
        pushIsland({
          title: exists ? "Removed Bookmark" : "Saved to Bookmarks",
          tone: exists ? "neutral" : "mint",
          durationMs: 2200,
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `bookmarks/${bmId}`);
      }
    },
    [bookmarks, pushIsland]
  );

  const getAppReviews = useCallback(
    (appId: string) => reviews.filter((r) => r.app_id === appId),
    [reviews]
  );

  const submitReview = useCallback(
    async (appId: string, rating: number, title: string, body: string) => {
      const user = getFirebaseAuth().currentUser;
      if (!user || !profile) return { ok: false, error: "Sign in with Google to post a review." };
      const revId = `${appId}_${user.uid}`;
      const nowIso = new Date().toISOString();
      try {
        const ref = doc(getFirebaseDb(), "reviews", revId);
        const existing = await getDoc(ref);
        await setDoc(ref, {
          appId,
          userId: user.uid,
          authorName: profile.display_name.slice(0, 80),
          rating: Math.max(1, Math.min(5, Math.round(rating))),
          title: title.trim().slice(0, 120),
          body: body.trim().slice(0, 2000),
          createdAt: existing.exists() ? String(existing.data().createdAt || nowIso) : nowIso,
          updatedAt: nowIso,
        });
        await loadPublicCatalog();
        pushIsland({ title: "Review Saved", subtitle: `${rating}.0 stars`, tone: "gold" });
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : "Could not save review." };
      }
    },
    [profile, loadPublicCatalog, pushIsland]
  );

  const toggleReaction = useCallback(
    async (reviewId: string, appId: string, reaction: ReactionType) => {
      const user = getFirebaseAuth().currentUser;
      if (!user) {
        pushIsland({ title: "Sign in to react", tone: "gold" });
        return;
      }
      const rxId = `${reviewId}_${user.uid}_${reaction}`;
      const hasIt = reactionsRaw.some((x) => String(x.id) === rxId);
      try {
        if (hasIt) {
          await deleteDoc(doc(getFirebaseDb(), "reviewReactions", rxId));
        } else {
          await setDoc(doc(getFirebaseDb(), "reviewReactions", rxId), {
            reviewId,
            appId,
            userId: user.uid,
            reaction,
            createdAt: new Date().toISOString(),
          });
        }
        await loadPublicCatalog();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `reviewReactions/${rxId}`);
      }
    },
    [reactionsRaw, loadPublicCatalog, pushIsland]
  );

  const toggleHelpful = useCallback(
    async (reviewId: string, appId: string) => {
      const user = getFirebaseAuth().currentUser;
      if (!user) {
        pushIsland({ title: "Sign in to vote helpful", tone: "gold" });
        return;
      }
      const hvId = `${reviewId}_${user.uid}`;
      const hasIt = helpfulRaw.some((x) => String(x.id) === hvId);
      try {
        if (hasIt) {
          await deleteDoc(doc(getFirebaseDb(), "reviewHelpful", hvId));
        } else {
          await setDoc(doc(getFirebaseDb(), "reviewHelpful", hvId), {
            reviewId,
            appId,
            userId: user.uid,
            createdAt: new Date().toISOString(),
          });
        }
        await loadPublicCatalog();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `reviewHelpful/${hvId}`);
      }
    },
    [helpfulRaw, loadPublicCatalog, pushIsland]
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
      const user = getFirebaseAuth().currentUser;
      const target = allApps.find((a) => a.id === payload.app_id);
      if (!user || !profile || !target) {
        return { ok: false, error: "Sign in with Google to submit a bug report." };
      }
      const nowIso = new Date().toISOString();
      try {
        await addDoc(collection(getFirebaseDb(), "bugReports"), {
          appId: target.id,
          appOwnerId: target.owner_id,
          appName: target.name.slice(0, 60),
          appSlug: target.slug.slice(0, 64),
          reporterId: user.uid,
          reporterName: profile.display_name.slice(0, 80),
          title: payload.title.trim().slice(0, 140),
          description: payload.description.trim().slice(0, 3000),
          deviceInfo: (payload.device_info.trim() || "Unknown Android Device").slice(0, 120),
          appVersion: (payload.app_version || target.current_version).slice(0, 24),
          severity: payload.severity,
          status: "open",
          developerNote: "",
          createdAt: nowIso,
          updatedAt: nowIso,
        });
        pushIsland({ title: "Bug Report Sent", subtitle: target.name, tone: "sky" });
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : "Failed to submit bug." };
      }
    },
    [allApps, profile, pushIsland]
  );

  const updateBugStatus = useCallback(
    async (bugId: string, status: BugStatus, note?: string) => {
      try {
        await updateDoc(doc(getFirebaseDb(), "bugReports", bugId), {
          status,
          developerNote: (note || "").slice(0, 500),
          updatedAt: new Date().toISOString(),
        });
        pushIsland({
          title: status === "fixed" ? "Bug Marked Fixed" : "Bug Reopened",
          tone: status === "fixed" ? "mint" : "gold",
        });
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : "Update failed." };
      }
    },
    [pushIsland]
  );

  const markNotificationRead = useCallback(async (id: string) => {
    try {
      await updateDoc(doc(getFirebaseDb(), "notifications", id), { isRead: true });
    } catch {
      // non-fatal
    }
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    const unread = notifications.filter((n) => !n.is_read);
    await Promise.all(
      unread.map((n) =>
        updateDoc(doc(getFirebaseDb(), "notifications", n.id), { isRead: true }).catch(() => {})
      )
    );
    pushIsland({ title: "All Caught Up", tone: "mint", durationMs: 2200 });
  }, [notifications, pushIsland]);

  const value: StoreContextValue = {
    loading,
    firebaseUser,
    profile,
    authError,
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
    signInWithGoogle,
    signOut,
    updateProfile,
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

function mapBug(id: string, x: Record<string, unknown>): BugReport {
  return {
    id,
    app_id: String(x.appId || ""),
    app_owner_id: String(x.appOwnerId || ""),
    app_name: String(x.appName || "App"),
    app_slug: String(x.appSlug || ""),
    reporter_id: String(x.reporterId || ""),
    reporter_name: String(x.reporterName || "Reporter"),
    title: String(x.title || ""),
    description: String(x.description || ""),
    device_info: String(x.deviceInfo || ""),
    app_version: String(x.appVersion || ""),
    severity: (x.severity as BugSeverity) || "medium",
    status: (x.status as BugStatus) || "open",
    developer_note: x.developerNote ? String(x.developerNote) : null,
    created_at: String(x.createdAt || new Date().toISOString()),
    updated_at: String(x.updatedAt || new Date().toISOString()),
  };
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
