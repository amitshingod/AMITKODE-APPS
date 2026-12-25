import type { Metadata } from "next";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { DEMO_APPS } from "@/lib/seed-data";
import { SITE_NAME } from "@/lib/constants";
import { AppDetailClient } from "@/components/apps/AppDetailClient";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;

  const supabase = await getSupabaseServerClient();
  let title = slug;
  let description = `Download and review ${slug} on ${SITE_NAME}.`;
  let image: string | undefined;

  if (supabase) {
    const { data } = await supabase
      .from("apps")
      .select("name, tagline, icon_url")
      .eq("slug", slug)
      .eq("status", "approved")
      .maybeSingle();
    if (data) {
      title = data.name;
      description = data.tagline || description;
      if (data.icon_url && data.icon_url.startsWith("http")) image = data.icon_url;
    }
  } else {
    const demo = DEMO_APPS.find((a) => a.slug === slug);
    if (demo) {
      title = demo.name;
      description = demo.tagline;
    }
  }

  return {
    title,
    description,
    openGraph: {
      title: `${title} · ${SITE_NAME}`,
      description,
      type: "website",
      ...(image ? { images: [{ url: image, width: 512, height: 512, alt: title }] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} · ${SITE_NAME}`,
      description,
    },
  };
}

export default async function AppDetailPage({ params }: PageProps) {
  const { slug } = await params;
  return <AppDetailClient slug={slug} />;
}
