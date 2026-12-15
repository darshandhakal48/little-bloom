import type { MetadataRoute } from "next";

import {
  isSearchIndexingEnabled,
  resolveSiteOrigin,
} from "@/features/bouquet/config/brand";

export default function sitemap(): MetadataRoute.Sitemap {
  if (!isSearchIndexingEnabled()) {
    return [];
  }

  const siteOrigin = resolveSiteOrigin();
  if (!siteOrigin) {
    return [];
  }

  return [
    {
      url: `${siteOrigin}/`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 1,
    },
  ];
}
