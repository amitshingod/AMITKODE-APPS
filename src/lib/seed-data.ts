import type { BugReport, Review, StoreApp, StoreNotification } from "./types";

function makeIconSvg(accent: string, bg2: string, glyph: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${bg2}"/>
      <stop offset="100%" stop-color="#07080a"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="18%" r="72%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.42"/>
      <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="128" height="128" rx="30" fill="url(#bg)"/>
  <rect width="128" height="128" rx="30" fill="url(#glow)"/>
  <rect x="2" y="2" width="124" height="124" rx="28" fill="none" stroke="${accent}" stroke-opacity="0.28" stroke-width="2"/>
  <g transform="translate(64 64)" fill="none" stroke="${accent}" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round">
    ${glyph}
  </g>
</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function makeScreenshotSvg(title: string, subtitle: string, accent: string, variant: number): string {
  const bars =
    variant === 0
      ? `<rect x="44" y="130" width="232" height="108" rx="22" fill="#101318" stroke="rgba(255,255,255,0.1)"/>
         <circle cx="160" cy="184" r="34" fill="none" stroke="rgba(255,255,255,0.1)" stroke-width="8"/>
         <path d="M160 150 A34 34 0 1 1 128 196" fill="none" stroke="${accent}" stroke-width="8" stroke-linecap="round"/>
         <rect x="44" y="262" width="110" height="84" rx="18" fill="#101318" stroke="rgba(255,255,255,0.08)"/>
         <rect x="166" y="262" width="110" height="84" rx="18" fill="#101318" stroke="rgba(255,255,255,0.08)"/>
         <rect x="64" y="294" width="66" height="8" rx="4" fill="${accent}" fill-opacity="0.8"/>
         <rect x="64" y="314" width="44" height="6" rx="3" fill="rgba(255,255,255,0.2)"/>
         <rect x="186" y="294" width="58" height="8" rx="4" fill="rgba(255,255,255,0.65)"/>
         <rect x="186" y="314" width="70" height="6" rx="3" fill="rgba(255,255,255,0.2)"/>
         <rect x="44" y="370" width="232" height="58" rx="29" fill="${accent}"/>`
      : variant === 1
      ? `<rect x="44" y="130" width="232" height="56" rx="18" fill="#101318" stroke="rgba(255,255,255,0.1)"/>
         <rect x="62" y="152" width="116" height="10" rx="5" fill="${accent}"/>
         <rect x="44" y="202" width="232" height="56" rx="18" fill="#101318" stroke="rgba(255,255,255,0.08)"/>
         <rect x="62" y="224" width="146" height="10" rx="5" fill="rgba(255,255,255,0.45)"/>
         <rect x="44" y="274" width="232" height="56" rx="18" fill="#101318" stroke="rgba(255,255,255,0.08)"/>
         <rect x="62" y="296" width="92" height="10" rx="5" fill="rgba(255,255,255,0.3)"/>
         <rect x="44" y="352" width="232" height="110" rx="22" fill="#0d1212" stroke="${accent}" stroke-opacity="0.3"/>
         <path d="M64 432 Q110 380 156 410 T256 376" fill="none" stroke="${accent}" stroke-width="4" stroke-linecap="round"/>`
      : `<rect x="44" y="130" width="108" height="132" rx="20" fill="#101318" stroke="${accent}" stroke-opacity="0.35"/>
         <rect x="168" y="130" width="108" height="132" rx="20" fill="#101318" stroke="rgba(255,255,255,0.09)"/>
         <rect x="44" y="278" width="108" height="132" rx="20" fill="#101318" stroke="rgba(255,255,255,0.09)"/>
         <rect x="168" y="278" width="108" height="132" rx="20" fill="#101318" stroke="rgba(255,255,255,0.09)"/>
         <circle cx="98" cy="196" r="24" fill="${accent}" fill-opacity="0.2" stroke="${accent}" stroke-width="3"/>
         <circle cx="222" cy="196" r="24" fill="rgba(255,255,255,0.06)"/>
         <circle cx="98" cy="344" r="24" fill="rgba(255,255,255,0.06)"/>
         <circle cx="222" cy="344" r="24" fill="${accent}" fill-opacity="0.16"/>
         <rect x="44" y="434" width="232" height="22" rx="11" fill="rgba(255,255,255,0.08)"/>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 560">
  <defs>
    <radialGradient id="topGlow" cx="50%" cy="0%" r="70%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#050505" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="320" height="560" rx="34" fill="#060709"/>
  <rect width="320" height="560" rx="34" fill="url(#topGlow)"/>
  <rect x="1" y="1" width="318" height="558" rx="33" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="2"/>
  <rect x="116" y="18" width="88" height="18" rx="9" fill="#000" stroke="rgba(255,255,255,0.1)"/>
  <text x="44" y="84" fill="#ffffff" font-family="Inter,system-ui,sans-serif" font-size="22" font-weight="600">${title}</text>
  <text x="44" y="108" fill="rgba(255,255,255,0.48)" font-family="Inter,system-ui,sans-serif" font-size="13">${subtitle}</text>
  ${bars}
  <rect x="92" y="502" width="136" height="36" rx="18" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.14)"/>
  <circle cx="122" cy="520" r="6" fill="${accent}"/>
  <circle cx="160" cy="520" r="5" fill="rgba(255,255,255,0.28)"/>
  <circle cx="198" cy="520" r="5" fill="rgba(255,255,255,0.28)"/>
</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const now = Date.now();
const daysAgo = (d: number) => new Date(now - d * 86_400_000).toISOString();

export const DEMO_APPS: StoreApp[] = [
  {
    id: "demo-pulse-focus",
    owner_id: "demo-dev-amitkode",
    developer_name: "AMITKODE Labs",
    slug: "pulse-focus",
    name: "PulseFocus",
    tagline: "AMOLED Pomodoro timer with liquid motion & zero ads.",
    description:
      "PulseFocus is a distraction-free deep work timer engineered for AMOLED displays. Features true #050505 battery-saving black surfaces, spring-animated focus rings, custom interval presets, offline session heatmaps, and gentle haptic nudges. Zero trackers, zero subscriptions, fully open source.",
    category: "Productivity",
    tags: ["timer", "amoled", "focus", "open-source", "offline"],
    icon_url: makeIconSvg(
      "#2EE59D",
      "#0c1e18",
      `<circle cx="0" cy="0" r="28" stroke-opacity="0.35"/><path d="M0 -28 A28 28 0 1 1 -24 14"/><path d="M0 -14 V0 L10 8"/>`
    ),
    screenshots: [
      makeScreenshotSvg("Focus Ring", "AMOLED 25:00 Deep Work", "#2EE59D", 0),
      makeScreenshotSvg("Session Log", "Weekly streaks offline", "#2EE59D", 1),
      makeScreenshotSvg("Presets", "Custom spring intervals", "#2EE59D", 2),
    ],
    current_version: "2.4.1",
    package_name: "dev.amitkode.pulsefocus",
    min_android: "9.0",
    apk_url: null,
    apk_size_bytes: 14_889_779,
    external_apk_url: null,
    changelog: "Added adaptive haptic ticks, battery saver AMOLED mode, and CSV session export.",
    status: "approved",
    is_featured: true,
    is_demo: true,
    downloads_count: 18420,
    rating_avg: 4.9,
    rating_count: 312,
    accent_color: "#2EE59D",
    created_at: daysAgo(45),
    updated_at: daysAgo(2),
    published_at: daysAgo(2),
    versions: [
      {
        id: "v-pf-241",
        app_id: "demo-pulse-focus",
        version: "2.4.1",
        changelog: "Added adaptive haptic ticks, battery saver AMOLED mode, and CSV session export.",
        apk_size_bytes: 14_889_779,
        created_at: daysAgo(2),
      },
      {
        id: "v-pf-230",
        app_id: "demo-pulse-focus",
        version: "2.3.0",
        changelog: "New liquid completion burst and Android 15 predictive back gesture.",
        apk_size_bytes: 14_210_000,
        created_at: daysAgo(22),
      },
    ],
  },
  {
    id: "demo-wallflux",
    owner_id: "demo-dev-nikhil",
    developer_name: "Nikhil Rao",
    slug: "wallflux-studio",
    name: "WallFlux",
    tagline: "Procedural shader wallpapers rendered live at 120Hz.",
    description:
      "Generate razor-sharp minimalist abstract and dark glass wallpapers right on your device using lightweight SDF shaders. Export crisp 4K stills or set live interactive parallax wallpapers that pause automatically when the screen sleeps.",
    category: "Customization",
    tags: ["wallpapers", "shaders", "minimal", "4k", "amoled"],
    icon_url: makeIconSvg(
      "#38BDF8",
      "#0b1a24",
      `<rect x="-26" y="-26" width="52" height="52" rx="14"/><path d="M-24 10 Q-6 -12 8 4 T26 -8"/>`
    ),
    screenshots: [
      makeScreenshotSvg("Shader Studio", "120Hz smoked glass art", "#38BDF8", 2),
      makeScreenshotSvg("4K Export", "Lossless PNG renders", "#38BDF8", 0),
    ],
    current_version: "1.8.0",
    package_name: "com.nikhilrao.wallflux",
    min_android: "10.0",
    apk_url: null,
    apk_size_bytes: 22_649_241,
    external_apk_url: null,
    changelog: "Added 12 new liquid-glass shader presets and one-tap 4K PNG exporter.",
    status: "approved",
    is_featured: true,
    is_demo: true,
    downloads_count: 14210,
    rating_avg: 4.8,
    rating_count: 228,
    accent_color: "#38BDF8",
    created_at: daysAgo(38),
    updated_at: daysAgo(5),
    published_at: daysAgo(5),
    versions: [
      {
        id: "v-wf-180",
        app_id: "demo-wallflux",
        version: "1.8.0",
        changelog: "Added 12 new liquid-glass shader presets and one-tap 4K PNG exporter.",
        apk_size_bytes: 22_649_241,
        created_at: daysAgo(5),
      },
    ],
  },
  {
    id: "demo-pocket-ledger",
    owner_id: "demo-dev-priya",
    developer_name: "Priya Deshmukh",
    slug: "pocket-ledger",
    name: "PocketLedger",
    tagline: "Private offline expense & UPI note tracker.",
    description:
      "Keep track of daily spending without linking bank accounts or uploading data to any cloud. PocketLedger stores everything encrypted locally with instant category breakdowns, monthly budgets, recurring bill alerts, and clean JSON backups.",
    category: "Finance",
    tags: ["expenses", "offline", "privacy", "budget", "upi"],
    icon_url: makeIconSvg(
      "#FBBF24",
      "#1d1709",
      `<rect x="-26" y="-18" width="52" height="36" rx="8"/><circle cx="0" cy="0" r="8"/><path d="M-26 -8 H26"/>`
    ),
    screenshots: [
      makeScreenshotSvg("Monthly Flow", "Offline encrypted totals", "#FBBF24", 1),
      makeScreenshotSvg("Budgets", "Zero bank logins", "#FBBF24", 0),
    ],
    current_version: "3.1.2",
    package_name: "in.priyadev.pocketledger",
    min_android: "8.0",
    apk_url: null,
    apk_size_bytes: 9_646_899,
    external_apk_url: null,
    changelog: "Improved CSV import speed and added monthly dark PDF summary generator.",
    status: "approved",
    is_featured: true,
    is_demo: true,
    downloads_count: 11890,
    rating_avg: 4.7,
    rating_count: 184,
    accent_color: "#FBBF24",
    created_at: daysAgo(60),
    updated_at: daysAgo(8),
    published_at: daysAgo(8),
  },
  {
    id: "demo-termbox",
    owner_id: "demo-dev-arjun",
    developer_name: "Arjun Nair",
    slug: "termbox-ssh",
    name: "TermBox Lite",
    tagline: "Pocket SSH client, snippet vault & ping monitor.",
    description:
      "Manage home servers, Raspberry Pi nodes, and free-tier VPS boxes straight from your phone. Includes Ed25519 key generation, biometric vault lock, quick command pills, and split terminal gestures.",
    category: "Developer Tools",
    tags: ["ssh", "terminal", "devops", "keys", "linux"],
    icon_url: makeIconSvg(
      "#2EE59D",
      "#0b1c17",
      `<rect x="-28" y="-22" width="56" height="44" rx="10"/><path d="M-14 -8 L-4 2 L-14 12"/><path d="M4 12 H16"/>`
    ),
    screenshots: [
      makeScreenshotSvg("SSH Vault", "Ed25519 keys on device", "#2EE59D", 1),
      makeScreenshotSvg("Nodes", "Real-time latency", "#2EE59D", 2),
    ],
    current_version: "2.0.0",
    package_name: "dev.arjunnair.termbox",
    min_android: "10.0",
    apk_url: null,
    apk_size_bytes: 12_792_627,
    external_apk_url: null,
    changelog: "Upgraded OpenSSH engine, added port forwarding profiles, and improved tablet layout.",
    status: "approved",
    is_featured: true,
    is_demo: true,
    downloads_count: 16540,
    rating_avg: 4.9,
    rating_count: 267,
    accent_color: "#2EE59D",
    created_at: daysAgo(30),
    updated_at: daysAgo(4),
    published_at: daysAgo(4),
  },
  {
    id: "demo-wavecut",
    owner_id: "demo-dev-karan",
    developer_name: "Karan Malhotra",
    slug: "wavecut-audio",
    name: "WaveCut",
    tagline: "Fast lossless ringtone & voice clip trimmer.",
    description:
      "Trim podcasts, voice memos, and songs with frame-accurate waveform scrubbing. Supports MP3, WAV, FLAC, and M4A with fade-in/out curves, silence detection, and zero-quality-loss local export.",
    category: "Media",
    tags: ["audio", "editor", "waveform", "offline", "lossless"],
    icon_url: makeIconSvg(
      "#FF5C8A",
      "#230d15",
      `<path d="M-24 0 V0 M-16 -14 V14 M-8 -24 V24 M0 -10 V10 M8 -20 V20 M16 -12 V12 M24 -4 V4"/>`
    ),
    screenshots: [
      makeScreenshotSvg("Waveform", "Frame-accurate trim", "#FF5C8A", 1),
      makeScreenshotSvg("Lossless", "MP3 · WAV · FLAC", "#FF5C8A", 0),
    ],
    current_version: "1.5.4",
    package_name: "com.karan.wavecut",
    min_android: "9.0",
    apk_url: null,
    apk_size_bytes: 18_350_080,
    external_apk_url: null,
    changelog: "Added smart silence remover and smoother pinch-to-zoom waveform controls.",
    status: "approved",
    is_featured: false,
    is_demo: true,
    downloads_count: 9340,
    rating_avg: 4.6,
    rating_count: 141,
    accent_color: "#FF5C8A",
    created_at: daysAgo(40),
    updated_at: daysAgo(12),
    published_at: daysAgo(12),
  },
  {
    id: "demo-glyph-notes",
    owner_id: "demo-dev-sneha",
    developer_name: "Sneha Kulkarni",
    slug: "glyph-notes",
    name: "GlyphNotes",
    tagline: "Local-first Markdown & quick capture scratchpad.",
    description:
      "Capture thoughts in milliseconds with live Markdown preview, wikilinks, pinned quick notes, and instant full-text search. Sync optionally via your own Git folder or keep everything 100% on-device.",
    category: "Productivity",
    tags: ["markdown", "notes", "local-first", "git", "fast"],
    icon_url: makeIconSvg(
      "#A86EFF",
      "#181028",
      `<path d="M-18 -24 H10 L20 -14 V24 H-18 Z"/><path d="M-10 -2 H12 M-10 8 H8"/>`
    ),
    screenshots: [
      makeScreenshotSvg("Markdown", "Instant live preview", "#A86EFF", 1),
      makeScreenshotSvg("Vault", "Local-first notes", "#A86EFF", 2),
    ],
    current_version: "1.3.7",
    package_name: "io.sneha.glyphnotes",
    min_android: "8.1",
    apk_url: null,
    apk_size_bytes: 7_549_747,
    external_apk_url: null,
    changelog: "Added slash commands, code block syntax highlighting, and home screen widget.",
    status: "approved",
    is_featured: false,
    is_demo: true,
    downloads_count: 7820,
    rating_avg: 4.5,
    rating_count: 96,
    accent_color: "#A86EFF",
    created_at: daysAgo(55),
    updated_at: daysAgo(15),
    published_at: daysAgo(15),
  },
  {
    id: "demo-byteguard",
    owner_id: "demo-dev-rohan",
    developer_name: "Rohan Verma",
    slug: "byteguard-scan",
    name: "ByteGuard",
    tagline: "Inspect APK permissions, trackers & SHA-256 hashes.",
    description:
      "Before sideloading any community APK, scan it locally with ByteGuard. View requested Android permissions, embedded ad SDK signatures, certificate fingerprints, and compare SHA-256 checksums offline.",
    category: "Utilities",
    tags: ["security", "apk", "privacy", "hash", "scanner"],
    icon_url: makeIconSvg(
      "#2EE59D",
      "#0b1d17",
      `<path d="M0 -28 L22 -18 V2 C22 16 12 24 0 28 C-12 24 -22 16 -22 2 V-18 Z"/><path d="M-8 2 L-2 8 L10 -6"/>`
    ),
    screenshots: [
      makeScreenshotSvg("APK Audit", "Permissions & trackers", "#2EE59D", 1),
      makeScreenshotSvg("Checksum", "SHA-256 verification", "#2EE59D", 0),
    ],
    current_version: "1.2.0",
    package_name: "com.rohanv.byteguard",
    min_android: "9.0",
    apk_url: null,
    apk_size_bytes: 6_815_744,
    external_apk_url: null,
    changelog: "Updated tracker signature database and added side-by-side APK hash comparator.",
    status: "approved",
    is_featured: false,
    is_demo: true,
    downloads_count: 10430,
    rating_avg: 4.8,
    rating_count: 173,
    accent_color: "#2EE59D",
    created_at: daysAgo(29),
    updated_at: daysAgo(18),
    published_at: daysAgo(18),
  },
  {
    id: "demo-orbit-habit",
    owner_id: "demo-dev-meera",
    developer_name: "Meera Joshi",
    slug: "orbit-habit",
    name: "Orbit Habit",
    tagline: "Gentle habit streaks with tactile liquid check-ins.",
    description:
      "Build lasting routines without guilt-tripping notifications. Orbit tracks daily habits with visual orbit rings, flexible rest days, streak freeze tokens, and weekly reflection charts.",
    category: "Lifestyle",
    tags: ["habits", "streaks", "wellness", "minimal", "widgets"],
    icon_url: makeIconSvg(
      "#38BDF8",
      "#0b1724",
      `<circle cx="0" cy="0" r="24" stroke-opacity="0.35"/><circle cx="0" cy="0" r="10"/><circle cx="17" cy="-17" r="5" fill="#38BDF8" stroke="none"/>`
    ),
    screenshots: [
      makeScreenshotSvg("Daily Orbit", "Calm streak rings", "#38BDF8", 0),
      makeScreenshotSvg("Insights", "Weekly completion rate", "#38BDF8", 2),
    ],
    current_version: "2.1.0",
    package_name: "app.meerajoshi.orbit",
    min_android: "9.0",
    apk_url: null,
    apk_size_bytes: 11_114_905,
    external_apk_url: null,
    changelog: "Introduced flexible weekly goals and smooth liquid progress ring animations.",
    status: "approved",
    is_featured: false,
    is_demo: true,
    downloads_count: 8910,
    rating_avg: 4.6,
    rating_count: 118,
    accent_color: "#38BDF8",
    created_at: daysAgo(34),
    updated_at: daysAgo(9),
    published_at: daysAgo(9),
  },
  {
    id: "demo-drift-circuit",
    owner_id: "demo-dev-studiozero",
    developer_name: "Studio Zero",
    slug: "pixel-runner",
    name: "Drift Circuit",
    tagline: "Minimal neon arcade racer crafted for 60–120fps.",
    description:
      "One-thumb precision drifting across procedurally generated dark circuits. Unlock minimal chassis palettes purely by playing—zero loot boxes, zero forced ads, offline leaderboard.",
    category: "Games",
    tags: ["arcade", "racing", "offline", "120fps", "indie"],
    icon_url: makeIconSvg(
      "#FF8A2B",
      "#241407",
      `<polygon points="0,-26 22,18 0,10 -22,18"/><path d="M0 10 V24"/>`
    ),
    screenshots: [
      makeScreenshotSvg("Night Track", "120fps neon drifting", "#FF8A2B", 0),
      makeScreenshotSvg("Garage", "Unlock palettes free", "#FF8A2B", 2),
    ],
    current_version: "1.0.9",
    package_name: "com.studiozero.drift",
    min_android: "9.0",
    apk_url: null,
    apk_size_bytes: 34_603_008,
    external_apk_url: null,
    changelog: "Added Endless Night track, ghost replay car, and controller support.",
    status: "approved",
    is_featured: false,
    is_demo: true,
    downloads_count: 21300,
    rating_avg: 4.7,
    rating_count: 389,
    accent_color: "#FF8A2B",
    created_at: daysAgo(26),
    updated_at: daysAgo(6),
    published_at: daysAgo(6),
  },
  {
    id: "demo-qr-forge",
    owner_id: "demo-dev-amitkode",
    developer_name: "AMITKODE Labs",
    slug: "qr-forge",
    name: "QR Forge",
    tagline: "Instant Wi-Fi, UPI & link QR studio without ads.",
    description:
      "Create clean vector-crisp QR codes for Wi-Fi networks, UPI payments, vCards, and URLs. Scan rapidly with zero history tracking and export high-DPI SVG or transparent PNG files.",
    category: "Utilities",
    tags: ["qr", "scanner", "upi", "wifi", "svg"],
    icon_url: makeIconSvg(
      "#2EE59D",
      "#0b1c17",
      `<rect x="-24" y="-24" width="18" height="18" rx="4"/><rect x="6" y="-24" width="18" height="18" rx="4"/><rect x="-24" y="6" width="18" height="18" rx="4"/><path d="M8 8 H16 V16 M22 22 H24 M8 22 H14"/>`
    ),
    screenshots: [
      makeScreenshotSvg("Vector QR", "UPI · Wi-Fi · Links", "#2EE59D", 2),
      makeScreenshotSvg("Export", "Transparent SVG & PNG", "#2EE59D", 1),
    ],
    current_version: "1.4.2",
    package_name: "dev.amitkode.qrforge",
    min_android: "8.0",
    apk_url: null,
    apk_size_bytes: 6_081_740,
    external_apk_url: null,
    changelog: "Added rounded module styles, UPI amount presets, and instant share sheet.",
    status: "approved",
    is_featured: false,
    is_demo: true,
    downloads_count: 6450,
    rating_avg: 4.8,
    rating_count: 88,
    accent_color: "#2EE59D",
    created_at: daysAgo(14),
    updated_at: daysAgo(1),
    published_at: daysAgo(1),
  },
];

export const DEMO_PENDING_APP: StoreApp = {
  id: "demo-pending-cinecast",
  owner_id: "demo-dev-maya",
  developer_name: "Maya Verma",
  slug: "subsync-player",
  name: "SubSync Mini",
  tagline: "Lightweight SRT subtitle timing shifter & previewer.",
  description:
    "Sync out-of-time subtitles on local videos directly on Android. Drag the timeline slider, preview cues live, and save clean UTF-8 .srt files without re-encoding video.",
  category: "Media",
  tags: ["subtitles", "srt", "video", "offline"],
  icon_url: makeIconSvg(
    "#38BDF8",
    "#0a1929",
    `<rect x="-26" y="-18" width="52" height="36" rx="8"/><path d="M-14 6 H4 M10 6 H16 M-14 -4 H16"/>`
  ),
  screenshots: [makeScreenshotSvg("Cue Sync", "Shift ms accurately", "#38BDF8", 1)],
  current_version: "0.9.4",
  package_name: "dev.mayaverma.subsync",
  min_android: "9.0",
  apk_url: null,
  apk_size_bytes: 8_421_376,
  external_apk_url: null,
  changelog: "Beta submission awaiting admin approval.",
  status: "pending",
  is_featured: false,
  is_demo: true,
  downloads_count: 0,
  rating_avg: 0,
  rating_count: 0,
  accent_color: "#38BDF8",
  created_at: daysAgo(1),
  updated_at: daysAgo(1),
};

export const DEMO_REVIEWS: Review[] = [
  {
    id: "rev-1",
    app_id: "demo-pulse-focus",
    user_id: "demo-u1",
    author_name: "Aarav Patel",
    rating: 5,
    title: "Pure AMOLED perfection",
    body: "Finally a Pomodoro timer that looks right on an OLED screen and respects battery life. Zero ads makes it an instant daily driver.",
    helpful_count: 24,
    is_demo: true,
    created_at: daysAgo(2),
    reactions: { love: 14, fire: 9, star: 6, like: 11, sparkles: 5 },
    user_reactions: [],
  },
  {
    id: "rev-2",
    app_id: "demo-pulse-focus",
    user_id: "demo-u2",
    author_name: "Kavya Iyer",
    rating: 5,
    title: "Love the haptic ticks",
    body: "Subtle spring motion feels premium without draining battery. CSV export works smoothly.",
    helpful_count: 11,
    is_demo: true,
    created_at: daysAgo(6),
    reactions: { love: 8, fire: 4, star: 5, like: 7, sparkles: 2 },
    user_reactions: [],
  },
  {
    id: "rev-3",
    app_id: "demo-wallflux",
    user_id: "demo-u3",
    author_name: "Divya Sharma",
    rating: 5,
    title: "Super crisp shader presets",
    body: "The smoked glass presets look straight out of a flagship concept video. Exporting 4K takes under two seconds.",
    helpful_count: 18,
    is_demo: true,
    created_at: daysAgo(4),
    reactions: { love: 12, fire: 16, star: 8, like: 6, sparkles: 9 },
    user_reactions: [],
  },
  {
    id: "rev-4",
    app_id: "demo-termbox",
    user_id: "demo-u4",
    author_name: "Siddharth Menon",
    rating: 5,
    title: "Saved me from SSH headaches",
    body: "Biometric lock plus quick command snippets on Android is awesome. Connects to my home Raspberry Pi immediately.",
    helpful_count: 31,
    is_demo: true,
    created_at: daysAgo(3),
    reactions: { love: 9, fire: 14, star: 11, like: 17, sparkles: 4 },
    user_reactions: [],
  },
];

export const DEMO_BUGS: BugReport[] = [
  {
    id: "bug-1",
    app_id: "demo-pulse-focus",
    app_name: "PulseFocus",
    app_slug: "pulse-focus",
    reporter_id: "demo-u5",
    reporter_name: "Vikram Singh",
    title: "Timer notification sound muffled on Android 14",
    description: "When DND priority mode is on, the session complete tone plays at a lower volume channel than media.",
    device_info: "Pixel 7 · Android 14",
    app_version: "2.4.0",
    severity: "medium",
    status: "fixed",
    developer_note: "Switched channel to ALARM stream in v2.4.1.",
    is_demo: true,
    created_at: daysAgo(7),
  },
  {
    id: "bug-2",
    app_id: "demo-wallflux",
    app_name: "WallFlux",
    app_slug: "wallflux-studio",
    reporter_id: "demo-u6",
    reporter_name: "Ananya Roy",
    title: "Export spinner stays visible after cancel",
    description: "If I press back during a 4K shader render, the subtle pill stays mounted for ~3 seconds.",
    device_info: "OnePlus 11R · Android 14",
    app_version: "1.8.0",
    severity: "low",
    status: "open",
    is_demo: true,
    created_at: daysAgo(2),
  },
];

export const DEMO_NOTIFICATIONS: StoreNotification[] = [
  {
    id: "notif-1",
    user_id: "demo-user",
    type: "app_approved",
    title: "Welcome to AMITKODE Store",
    message: "You are viewing Demo Preview Mode with 10 sample apps. Connect Supabase in .env.local to go live for ₹0.",
    is_read: false,
    created_at: daysAgo(0.1),
  },
  {
    id: "notif-2",
    user_id: "demo-user",
    type: "new_version",
    title: "PulseFocus v2.4.1",
    message: "Adaptive haptic ticks, battery saver AMOLED mode, and CSV session export are now available.",
    app_id: "demo-pulse-focus",
    app_slug: "pulse-focus",
    is_read: false,
    created_at: daysAgo(2),
  },
];
