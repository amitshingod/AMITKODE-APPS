import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/constants";
import { AppDetailClient } from "@/components/apps/AppDetailClient";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const pretty = slug
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");

  return {
    title: pretty,
    description: `Download, rate, review, and report bugs for ${pretty} on ${SITE_NAME}.`,
    openGraph: {
      title: `${pretty} · ${SITE_NAME}`,
      description: `Download, rate, review, and report bugs for ${pretty} on ${SITE_NAME}.`,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: `${pretty} · ${SITE_NAME}`,
      description: `Download, rate, review, and report bugs for ${pretty} on ${SITE_NAME}.`,
    },
  };
}

export default async function AppDetailPage({ params }: PageProps) {
  const { slug } = await params;
  return <AppDetailClient slug={slug} />;
}
