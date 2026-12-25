# AMITKODE Store — Community App Store (₹0 Production Stack)

A complete, production-ready **Community App Store** built with **Next.js 15 (App Router)**, **TypeScript**, **Tailwind CSS**, **Lucide Icons**, **Supabase Free Tier**, and **Vercel Free Tier**. Total cost: **₹0** — no paid APIs, no credit card required.

Featuring a signature dark AMOLED (`#050505`) smoked-glass aesthetic with mint (`#2EE59D`) accents and WebGL SDF micro-interactions:
- **Liquid Tabs** (floating bottom dock with polynomial `smin` liquid bridge + CSS spring fallback)
- **OTP Fusion** (odometer drum digit tiles melting into an emerald Verified capsule)
- **Face ID Unlock** (scanning reticle morphing into Unlocked capsule)
- **Liquid Rating** (draggable bottom-to-top liquid gold fill stars)
- **Live Download** (Split Confirm → real `ReadableStream` download speed ring → Saved capsule)
- **Reaction Dock** (floating Love / Fire / Star / Like / Spark reactions with live counter)
- **Split Confirm** (dual-step Cancel / Confirm morphing pill for install, delete, review, reject)
- **Dynamic Island** (top status pill for live downloads, approvals, and alerts)
- **Magnetic Save** (pointer-attracting bookmark pill)

---

## Pages Included (12 Routes)

| Route | Purpose |
| --- | --- |
| `/` | Home — Featured spotlight, live stats, category pills, Trending, Top Rated, Fresh Releases |
| `/discover` | Discover & Categories — filter by category, sort (Trending / New / Top Rated / Featured), Grid/List toggle |
| `/search` | Live Search across names, taglines, descriptions, developers & tags + recent searches |
| `/apps/[slug]` | App Detail — SEO + Open Graph, carousel + lightbox, `LiveDownload`, `LiquidRating`, `ReactionDock`, version history, bug report form |
| `/publish` | Publish App — icon/screenshot/APK upload (50 MB validation) + optional external HTTPS APK link |
| `/dashboard` | Developer Dashboard — KPIs, edit apps, release new versions, delete apps, triage bug reports (Open/Fixed) |
| `/admin` | Admin Panel — Pending approval queue, Approve/Reject with reason, Featured picks manager |
| `/profile` | Profile — avatar upload, display name, username, bio, developer badge, sign out |
| `/login` | Login — Email OTP (`OTPFusion`) + Google OAuth + `FaceIDUnlock` transition |
| `/bookmarks` | Saved apps library |
| `/notifications` | Approval/rejection, new version & bug notifications |
| `/about` | ₹0 architecture transparency, free-tier limits & alternatives |

Plus PWA (`manifest.webmanifest`, `public/sw.js`, vector icons), dynamic `sitemap.xml`, and `robots.txt`.

---

## Dual-Mode Behavior (Honest Preview vs Live Supabase)

- **Without env variables**: runs in **Demo Preview Mode** using 10 realistic seeded demo apps persisted in `localStorage` so you can immediately explore and test every flow.
  - Demo listings download a transparent text manifest (`-DEMO-INFO.txt`) instead of fake APK binaries.
  - Login lets you enter any email + 4-digit code to preview `OTPFusion` & `FaceIDUnlock`.
  - Admin Panel offers a local **Enable Local Admin Preview** toggle.
- **With Supabase env variables**: switches cleanly to **real Supabase Auth, Postgres, RLS, Storage, and atomic RPC download counters**.

---

## Quick Start (Local Development)

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.

---

## Free ₹0 Production Deployment Guide (Step by Step)

### Step 1: Create a Free Supabase Project
1. Go to [https://supabase.com](https://supabase.com) and sign in with GitHub (no credit card needed).
2. Click **New Project**, choose the **Free** plan, pick the closest region (e.g. **Mumbai / ap-south-1**), and set a strong DB password.

### Step 2: Run Database Schema & Storage Buckets
1. Open **SQL Editor → New Query** in Supabase.
2. Copy and run the entire contents of [`supabase/schema.sql`](supabase/schema.sql).
   - This creates all tables (`profiles`, `apps`, `app_versions`, `reviews`, `review_reactions`, `app_reactions`, `review_helpful_votes`, `bug_reports`, `bookmarks`, `notifications`, `download_events`).
   - Sets up triggers for auto-profile creation, rating recalculation, helpful count, approval notifications, and version update alerts to bookmarked users.
   - Creates atomic `increment_download()` RPC with 30-second anti-spam deduplication.
   - Enables **Row Level Security (RLS)** on every table so users can only edit/delete their own apps and only admins can approve/feature apps.
   - Creates 3 public storage buckets with MIME & size caps:
     - `app-icons` (2 MB max, PNG/JPG/WebP)
     - `app-screenshots` (5 MB max, PNG/JPG/WebP)
     - `app-apks` (50 MB max, `.apk`)

### Step 3: Seed 10 Realistic Demo Apps (Optional)
1. In **SQL Editor → New Query**, paste and run [`supabase/seed.sql`](supabase/seed.sql).
2. Every demo app is flagged `is_demo = true`. Remove them anytime with:
   ```sql
   delete from public.apps where is_demo = true;
   ```

### Step 4: Configure Auth (Email OTP + Google Login)
1. **Email OTP**: Supabase → **Authentication → Providers → Email** → ensure **Enable Email provider** is ON.
   - In **Authentication → Email Templates → Magic Link / One-Time Password**, include `{{ .Token }}` so users receive the 6-digit OTP code.
2. **Google OAuth**:
   - Create a free OAuth 2.0 Client ID in [Google Cloud Console](https://console.cloud.google.com).
   - Add Supabase's callback URL (`https://<YOUR-PROJECT>.supabase.co/auth/v1/callback`) as an Authorized Redirect URI.
   - Paste the Client ID and Client Secret in Supabase → **Authentication → Providers → Google**.
3. **Redirect URLs**:
   - In Supabase → **Authentication → URL Configuration**, add:
     - `http://localhost:3000/auth/callback`
     - `https://<your-vercel-app>.vercel.app/auth/callback`

### Step 5: Promote Your First Admin Account
1. Sign in once on your deployed app (via Email OTP or Google).
2. Run in Supabase SQL Editor:
   ```sql
   update public.profiles
   set role = 'admin',
       is_developer = true,
       developer_badge = 'Store Founder'
   where email = 'your-email@example.com';
   ```

### Step 6: Deploy Free on Vercel
1. Push this repo to GitHub.
2. Go to [https://vercel.com](https://vercel.com) → **Add New Project** → select `AMITKODE-APPS`.
3. Add Environment Variables:
   - `NEXT_PUBLIC_SUPABASE_URL` → Supabase **Settings → API → Project URL**
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` → Supabase **Settings → API → anon public**
   - `NEXT_PUBLIC_SITE_URL` → `https://<your-vercel-app>.vercel.app`
4. Click **Deploy**. Total cost: **₹0**.

---

## Honest Free-Tier Limits & Free Alternatives

| Resource | Free Tier Limit | Free Alternative When Growing |
| --- | --- | --- |
| **APK Upload Size** | 50 MB / file on Supabase Storage | Use the **External HTTPS APK URL** field with **GitHub Releases** (up to 2 GB / file, ₹0) or **Cloudflare R2** (10 GB free) |
| **Total Storage** | 1 GB total on Supabase | Compress screenshots to WebP & host release APKs on GitHub Releases |
| **Monthly Bandwidth** | 5 GB egress on Supabase Storage | Serve high-traffic APKs via GitHub Releases (unlimited public egress) |
| **Email OTP Rate** | ~2–4 emails/hr on default Supabase SMTP | Connect **Resend** free tier (3,000 emails/mo) or **Brevo** SMTP inside Supabase Auth settings |
| **Hosting** | Vercel Hobby (100 GB bandwidth/mo) | Free forever for personal/community projects |

---

## Support & Community

- YouTube (OneShot): https://youtube.com/@oneshot_ytss?si=FCcjdiobOz5Yz4R4x
- Instagram: https://www.instagram.com/amit.shingad?evlk=MXZjd3JwMjc3MmZqbw==
- Telegram: https://t.me/ai_to_make_master
- AMITKODE Instagram: [@amitkode.dev](https://www.instagram.com/amitkode.dev)
- AMITKODE YouTube: [@theamitkode](https://youtube.com/@theamitkode)