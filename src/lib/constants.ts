export const APP_CATEGORIES = [
  "All",
  "Productivity",
  "Developer Tools",
  "Utilities",
  "Customization",
  "Finance",
  "Media",
  "Lifestyle",
  "Games",
  "Education",
  "Social",
] as const;

export const MAX_APK_BYTES = 50 * 1024 * 1024; // 50 MB Supabase free tier cap
export const MAX_ICON_BYTES = 2 * 1024 * 1024; // 2 MB
export const MAX_SCREENSHOT_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_SCREENSHOTS_COUNT = 6;

export const SITE_NAME = "AMITKODE Store";
export const SITE_TAGLINE = "Community App Store — Discover, test, rate & ship Android apps for ₹0.";

export const COMMUNITY_LINKS = {
  youtubeMain: "https://youtube.com/@oneshot_ytss?si=FCcjdiobOz5Yz4R4x",
  instagramPersonal: "https://www.instagram.com/amit.shingad?evlk=MXZjd3JwMjc3MmZqbw==",
  telegram: "https://t.me/ai_to_make_master",
  instagramAmitkode: "https://www.instagram.com/amitkode.dev",
  instagramAmitkodeHandle: "@amitkode.dev",
  youtubeAmitkode: "https://youtube.com/@theamitkode",
  youtubeAmitkodeHandle: "@theamitkode",
} as const;

export const ACCENT_SWATCHES = [
  "#2EE59D",
  "#38BDF8",
  "#FF5C8A",
  "#FBBF24",
  "#A86EFF",
  "#FF8A2B",
] as const;

export const FREE_TIER_LIMITS = [
  {
    resource: "APK File Upload",
    freeLimit: "50 MB per file (Supabase Storage free tier)",
    alternative: "Use the optional External HTTPS APK URL field pointing to GitHub Releases (up to 2 GB/file, ₹0) or Cloudflare R2 (10 GB free).",
  },
  {
    resource: "Total Storage",
    freeLimit: "1 GB total across icons, screenshots & APKs",
    alternative: "Compress screenshots to WebP and host large release APKs on GitHub Releases.",
  },
  {
    resource: "Database Size",
    freeLimit: "500 MB Postgres database",
    alternative: "Metadata, reviews, and bug reports are tiny—enough for tens of thousands of apps.",
  },
  {
    resource: "Email OTP Rate Limit",
    freeLimit: "Default Supabase SMTP (~2–4 emails/hour)",
    alternative: "Plug in Resend free tier (3,000 emails/month) or Brevo SMTP in Supabase Auth settings for production OTP volume.",
  },
  {
    resource: "Monthly Egress",
    freeLimit: "5 GB bandwidth/month on Supabase Storage",
    alternative: "Mirror popular APK binaries on GitHub Releases (unlimited public download bandwidth).",
  },
  {
    resource: "Hosting",
    freeLimit: "Vercel Hobby (100 GB bandwidth, ₹0 forever for personal/community projects)",
    alternative: "Cloudflare Pages + OpenNext or self-host via Docker if you outgrow Hobby.",
  },
] as const;
