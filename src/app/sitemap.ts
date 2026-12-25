import type { MetadataRoute } from "next";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { DEMO_APPS } from "@/lib/seed-data";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "https://amitkode-store.vercel.app";

  const staticRoutes = ["", "/discover", "/search", "/publish", "/about", "/login"].map(
    (path) => ({
      url: `${base}${path}`,
      lastModified: new Date(),
      changeFrequency: "daily" as const,
      priority: path === "" ? 1 : 0.8,
    })
  );

  let slugs: string[] = DEMO_APPS.map((a) => a.slug);
  const supabase = await getSupabaseServerClient();
  if (supabase) {
    const { data } = await supabase.from("apps").select("slug, updated_at").eq("status", "approved");
    if (data && data.length > 0) {
      slugs = data.map((row) => row.slug as string);
    }
  }

  const appRoutes = slugs.map((slug) => ({
    url: `${base}/apps/${slug}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));

  return [...staticRoutes, ...appRoutes];
}
