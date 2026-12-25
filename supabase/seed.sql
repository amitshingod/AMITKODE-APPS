-- ============================================================================
-- AMITKODE Community App Store — Demo Seed Data (10 Realistic Apps)
-- Clearly marked is_demo = true so you can remove them anytime:
--   delete from public.apps where is_demo = true;
-- Run AFTER supabase/schema.sql in Supabase SQL Editor.
-- ============================================================================

insert into public.apps (
  slug, name, developer_name, tagline, description, category, tags,
  current_version, package_name, min_android, apk_size_bytes, changelog,
  status, is_featured, is_demo, downloads_count, rating_avg, rating_count, accent_color, published_at
) values
(
  'pulse-focus',
  'PulseFocus',
  'AMITKODE Labs',
  'AMOLED Pomodoro timer with liquid motion & zero ads.',
  'PulseFocus is a distraction-free deep work timer engineered for AMOLED displays. Features true #050505 battery-saving black surfaces, spring-animated focus rings, custom interval presets, offline session heatmaps, and gentle haptic nudges. Zero trackers, zero subscriptions, fully open source.',
  'Productivity',
  array['timer', 'amoled', 'focus', 'open-source', 'offline'],
  '2.4.1',
  'dev.amitkode.pulsefocus',
  '9.0',
  14889779,
  'Added adaptive haptic ticks, battery saver AMOLED mode, and CSV session export.',
  'approved', true, true, 18420, 4.90, 312, '#2EE59D', now() - interval '2 days'
),
(
  'wallflux-studio',
  'WallFlux',
  'Nikhil Rao',
  'Procedural shader wallpapers rendered live at 120Hz.',
  'Generate razor-sharp minimalist abstract and dark glass wallpapers right on your device using lightweight SDF shaders. Export crisp 4K stills or set live interactive parallax wallpapers that pause automatically when the screen sleeps.',
  'Customization',
  array['wallpapers', 'shaders', 'minimal', '4k', 'amoled'],
  '1.8.0',
  'com.nikhilrao.wallflux',
  '10.0',
  22649241,
  'Added 12 new liquid-glass shader presets and one-tap 4K PNG exporter.',
  'approved', true, true, 14210, 4.80, 228, '#38BDF8', now() - interval '5 days'
),
(
  'pocket-ledger',
  'PocketLedger',
  'Priya Deshmukh',
  'Private offline expense & UPI note tracker.',
  'Keep track of daily spending without linking bank accounts or uploading data to any cloud. PocketLedger stores everything encrypted locally with instant category breakdowns, monthly budgets, recurring bill alerts, and clean JSON backups.',
  'Finance',
  array['expenses', 'offline', 'privacy', 'budget', 'upi'],
  '3.1.2',
  'in.priyadev.pocketledger',
  '8.0',
  9646899,
  'Improved CSV import speed and added monthly dark PDF summary generator.',
  'approved', true, true, 11890, 4.70, 184, '#FBBF24', now() - interval '8 days'
),
(
  'wavecut-audio',
  'WaveCut',
  'Karan Malhotra',
  'Fast lossless ringtone & voice clip trimmer.',
  'Trim podcasts, voice memos, and songs with frame-accurate waveform scrubbing. Supports MP3, WAV, FLAC, and M4A with fade-in/out curves, silence detection, and zero-quality-loss local export.',
  'Media',
  array['audio', 'editor', 'waveform', 'offline', 'lossless'],
  '1.5.4',
  'com.karan.wavecut',
  '9.0',
  18350080,
  'Added smart silence remover and smoother pinch-to-zoom waveform controls.',
  'approved', false, true, 9340, 4.60, 141, '#FF5C8A', now() - interval '12 days'
),
(
  'termbox-ssh',
  'TermBox Lite',
  'Arjun Nair',
  'Pocket SSH client, snippet vault & ping monitor.',
  'Manage home servers, Raspberry Pi nodes, and free-tier VPS boxes straight from your phone. Includes Ed25519 key generation, biometric vault lock, quick command pills, and split terminal gestures.',
  'Developer Tools',
  array['ssh', 'terminal', 'devops', 'keys', 'linux'],
  '2.0.0',
  'dev.arjunnair.termbox',
  '10.0',
  12792627,
  'Upgraded OpenSSH engine, added port forwarding profiles, and improved tablet layout.',
  'approved', true, true, 16540, 4.90, 267, '#2EE59D', now() - interval '4 days'
),
(
  'glyph-notes',
  'GlyphNotes',
  'Sneha Kulkarni',
  'Local-first Markdown & quick capture scratchpad.',
  'Capture thoughts in milliseconds with live Markdown preview, wikilinks, pinned quick notes, and instant full-text search. Sync optionally via your own Git folder or keep everything 100% on-device.',
  'Productivity',
  array['markdown', 'notes', 'local-first', 'git', 'fast'],
  '1.3.7',
  'io.sneha.glyphnotes',
  '8.1',
  7549747,
  'Added slash commands, code block syntax highlighting, and home screen widget.',
  'approved', false, true, 7820, 4.50, 96, '#A86EFF', now() - interval '15 days'
),
(
  'byteguard-scan',
  'ByteGuard',
  'Rohan Verma',
  'Inspect APK permissions, trackers & SHA-256 hashes.',
  'Before sideloading any community APK, scan it locally with ByteGuard. View requested Android permissions, embedded ad SDK signatures, certificate fingerprints, and compare SHA-256 checksums offline.',
  'Utilities',
  array['security', 'apk', 'privacy', 'hash', 'scanner'],
  '1.2.0',
  'com.rohanv.byteguard',
  '9.0',
  6815744,
  'Updated tracker signature database and added side-by-side APK hash comparator.',
  'approved', false, true, 10430, 4.80, 173, '#2EE59D', now() - interval '18 days'
),
(
  'orbit-habit',
  'Orbit Habit',
  'Meera Joshi',
  'Gentle habit streaks with tactile liquid check-ins.',
  'Build lasting routines without guilt-tripping notifications. Orbit tracks daily habits with visual orbit rings, flexible rest days, streak freeze tokens, and weekly reflection charts.',
  'Lifestyle',
  array['habits', 'streaks', 'wellness', 'minimal', 'widgets'],
  '2.1.0',
  'app.meerajoshi.orbit',
  '9.0',
  11114905,
  'Introduced flexible weekly goals and smooth liquid progress ring animations.',
  'approved', false, true, 8910, 4.60, 118, '#38BDF8', now() - interval '9 days'
),
(
  'pixel-runner',
  'Drift Circuit',
  'Studio Zero',
  'Minimal neon arcade racer crafted for 60–120fps.',
  'One-thumb precision drifting across procedurally generated dark circuits. Unlock minimal chassis palettes purely by playing—zero loot boxes, zero forced ads, offline leaderboard.',
  'Games',
  array['arcade', 'racing', 'offline', '120fps', 'indie'],
  '1.0.9',
  'com.studiozero.drift',
  '9.0',
  34603008,
  'Added Endless Night track, ghost replay car, and controller support.',
  'approved', false, true, 21300, 4.70, 389, '#FF8A2B', now() - interval '6 days'
),
(
  'qr-forge',
  'QR Forge',
  'AMITKODE Labs',
  'Instant Wi-Fi, UPI & link QR studio without ads.',
  'Create clean vector-crisp QR codes for Wi-Fi networks, UPI payments, vCards, and URLs. Scan rapidly with zero history tracking and export high-DPI SVG or transparent PNG files.',
  'Utilities',
  array['qr', 'scanner', 'upi', 'wifi', 'svg'],
  '1.4.2',
  'dev.amitkode.qrforge',
  '8.0',
  6081740,
  'Added rounded module styles, UPI amount presets, and instant share sheet.',
  'approved', false, true, 6450, 4.80, 88, '#2EE59D', now() - interval '1 day'
)
on conflict (slug) do nothing;

-- Seed initial version records for demo apps
insert into public.app_versions (app_id, version, changelog, apk_size_bytes)
select id, current_version, changelog, apk_size_bytes
from public.apps
where is_demo = true
on conflict (app_id, version) do nothing;

-- Seed sample demo reviews (linked to null user_id with author_name)
insert into public.reviews (app_id, user_id, author_name, rating, title, body, helpful_count, is_demo)
select id, null, 'Aarav Patel', 5, 'Pure AMOLED perfection', 'Finally a Pomodoro timer that looks right on an OLED screen and respects battery life. Zero ads makes it an instant daily driver.', 24, true
from public.apps where slug = 'pulse-focus'
on conflict do nothing;

insert into public.reviews (app_id, user_id, author_name, rating, title, body, helpful_count, is_demo)
select id, null, 'Divya Sharma', 5, 'Super crisp shader presets', 'The smoked glass presets look straight out of a flagship concept video. Exporting 4K takes under two seconds on my phone.', 18, true
from public.apps where slug = 'wallflux-studio'
on conflict do nothing;

insert into public.reviews (app_id, user_id, author_name, rating, title, body, helpful_count, is_demo)
select id, null, 'Siddharth Menon', 5, 'Saved me from SSH headaches', 'Biometric lock plus quick command snippets on Android is awesome. Connects to my home Pi immediately.', 31, true
from public.apps where slug = 'termbox-ssh'
on conflict do nothing;
