import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/components/providers/StoreProvider";
import { DynamicIsland } from "@/components/interactions/DynamicIsland";
import { TopHeader } from "@/components/layout/TopHeader";
import { LiquidBottomDock } from "@/components/layout/LiquidBottomDock";
import { Footer } from "@/components/layout/Footer";
import { PwaRegistrar } from "@/components/pwa/PwaRegistrar";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/constants";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://amitkode-store.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${SITE_NAME} — Community App Store`,
    template: `%s · ${SITE_NAME}`,
  },
  description: SITE_TAGLINE,
  applicationName: SITE_NAME,
  keywords: [
    "community app store",
    "android apk",
    "indie apps",
    "open source apps",
    "amitkode",
    "free app store",
  ],
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: `${SITE_NAME} — Community App Store`,
    description: SITE_TAGLINE,
    url: siteUrl,
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} — Community App Store`,
    description: SITE_TAGLINE,
  },
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icons/icon-192.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/icons/icon-192.svg" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#050505",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} dark`}>
      <body className="min-h-screen bg-amoled font-sans text-[#f5f5f7] antialiased studio-grain">
        <StoreProvider>
          <PwaRegistrar />
          <DynamicIsland />
          <div className="flex min-h-screen flex-col">
            <TopHeader />
            <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 sm:px-6 sm:pt-8">
              {children}
            </main>
            <Footer />
          </div>
          <LiquidBottomDock />
        </StoreProvider>
      </body>
    </html>
  );
}
