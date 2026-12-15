import type { MetadataRoute } from "next";

import { BRAND_CONFIG, SEO_CONFIG } from "@/features/bouquet/config/brand";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: BRAND_CONFIG.name,
    short_name: BRAND_CONFIG.name,
    description: SEO_CONFIG.description,
    start_url: "/",
    display: "standalone",
    background_color: BRAND_CONFIG.backgroundColor,
    theme_color: BRAND_CONFIG.themeColor,
    icons: [
      {
        src: "/icons/icon-192x192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icons/icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/icons/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}
