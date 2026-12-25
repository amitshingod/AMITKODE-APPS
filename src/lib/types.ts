export type UserRole = "user" | "developer" | "admin";
export type AppStatus = "pending" | "approved" | "rejected";
export type BugStatus = "open" | "fixed";
export type BugSeverity = "low" | "medium" | "high" | "critical";
export type ReactionType = "love" | "fire" | "star" | "like" | "sparkles";
export type NotificationType =
  | "app_approved"
  | "app_rejected"
  | "new_version"
  | "bug_report"
  | "bug_fixed"
  | "new_review";

export interface Profile {
  id: string;
  email?: string | null;
  username: string;
  display_name: string;
  avatar_url?: string | null;
  bio: string;
  role: UserRole;
  is_developer: boolean;
  developer_badge?: string | null;
  website_url?: string | null;
  created_at: string;
}

export interface AppVersion {
  id: string;
  app_id: string;
  version: string;
  changelog: string;
  apk_url?: string | null;
  apk_size_bytes: number;
  external_apk_url?: string | null;
  created_at: string;
}

export interface StoreApp {
  id: string;
  owner_id?: string | null;
  developer_name: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  category: string;
  tags: string[];
  icon_url?: string | null;
  screenshots: string[];
  current_version: string;
  package_name?: string | null;
  min_android: string;
  apk_url?: string | null;
  apk_storage_path?: string | null;
  apk_size_bytes: number;
  external_apk_url?: string | null;
  changelog: string;
  status: AppStatus;
  rejection_reason?: string | null;
  is_featured: boolean;
  is_demo: boolean;
  downloads_count: number;
  rating_avg: number;
  rating_count: number;
  accent_color: string;
  created_at: string;
  updated_at: string;
  published_at?: string | null;
  versions?: AppVersion[];
}

export interface Review {
  id: string;
  app_id: string;
  user_id?: string | null;
  author_name: string;
  rating: number;
  title: string;
  body: string;
  helpful_count: number;
  is_demo: boolean;
  created_at: string;
  reactions?: Record<ReactionType, number>;
  user_reactions?: ReactionType[];
  user_helpful?: boolean;
}

export interface BugReport {
  id: string;
  app_id: string;
  app_name?: string;
  app_slug?: string;
  reporter_id?: string | null;
  reporter_name: string;
  title: string;
  description: string;
  device_info: string;
  app_version: string;
  severity: BugSeverity;
  status: BugStatus;
  developer_note?: string | null;
  is_demo: boolean;
  created_at: string;
}

export interface StoreNotification {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  message: string;
  app_id?: string | null;
  app_slug?: string | null;
  is_read: boolean;
  created_at: string;
}

export interface IslandAlert {
  id: string;
  title: string;
  subtitle?: string;
  tone: "mint" | "sky" | "gold" | "danger" | "neutral";
  kind?: "toast" | "download" | "approval" | "version";
  progress?: number;
  durationMs?: number;
}
