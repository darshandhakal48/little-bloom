import type { MetadataRoute } from "next";

import {
  isSearchIndexingEnabled,
  resolveSiteOrigin,
} from "@/features/bouquet/config/brand";

export default function robots(): MetadataRoute.Robots {
  const allowIndexing = isSearchIndexingEnabled();
  const siteOrigin = resolveSiteOrigin();

  if (!allowIndexing) {
    return {
      rules: {
        userAgent: "*",
        disallow: "/",
      },
    };
  }

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/*?camera=*", "/*?fallback=*"],
    },
    ...(siteOrigin ? { sitemap: `${siteOrigin}/sitemap.xml` } : {}),
  };
}
