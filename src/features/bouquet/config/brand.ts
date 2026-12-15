import { env } from "@/shared/lib/env";

/**
 * Central brand, gift sender, invitation, and SEO configuration for A Little Bloom.
 * Update SENDER_CONFIG.name here to personalize the bouquet credit without editing components.
 */

export const BRAND_CONFIG = {
  name: "A Little Bloom",
  tagline: "A little something, just for you. ♡",
  botanicalCaption: "Blush Rose · Ivory Ranunculus · Soft Pink Tulip",
  themeColor: "#F6F1E9",
  backgroundColor: "#F6F1E9",
  brandMarkPath: "/icons/brand-mark.png",
  fallbackBouquetPath: "/images/bouquet-fallback.png",
  ogImagePath: "/og/a-little-bloom-og.png",
  ogImageWidth: 1200,
  ogImageHeight: 630,
  ogImageAlt:
    "A Little Bloom — A blush garden rose, ivory ranunculus, soft pink tulip, and sage eucalyptus bouquet wrapped in folded ivory paper with a champagne-blush satin bow.",
} as const;

export const SENDER_CONFIG = {
  /** Change this single value to update the gift sender attribution across the app. */
  name: "Darshan Dhakal",
  prefix: "Delivered with a little love by",
  /** Trailing delicate heart suffix appended to the sender signature. */
  heartSuffix: "♡",
} as const;

export function formatSenderSignature(): string {
  return `${SENDER_CONFIG.name} ${SENDER_CONFIG.heartSuffix}`;
}

export const INVITATION_COPY = {
  brandLabel: BRAND_CONFIG.name,
  headlineLead: "A little something,",
  headlineAccent: "just for you. ♡",
  headlineFull: "A little something, just for you. ♡",
  description:
    "Some things are better given as a surprise. I made this little bloom with you in mind.",
  ctaLabel: "Open your little surprise ♡",
  ctaAriaLabel:
    "Open your little surprise and begin the floral bouquet reveal",
  footerWhisper: "made with care",
} as const;

export const SEO_CONFIG = {
  siteName: BRAND_CONFIG.name,
  title: "A Little Bloom — A Little Something for You",
  description:
    "A little digital flower gift, made with care. Discover a beautiful bouquet through a personal cinematic experience.",
  locale: "en_US",
} as const;

/**
 * Resolves the configured production origin from environment variables.
 * Never fabricates a domain — returns null when no real site URL is configured.
 */
export function resolveSiteOrigin(): string | null {
  const siteUrl = env.NEXT_PUBLIC_SITE_URL?.trim() ?? "";
  const appUrl = env.APP_URL?.trim() ?? "";
  const raw = siteUrl.length > 0 ? siteUrl : appUrl;

  if (!raw || raw.includes("MY_APP_URL")) {
    return null;
  }

  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

/**
 * Personal digital gifts default to `noindex, nofollow` so private gift links
 * stay intimate and unindexed unless explicitly opted in via NEXT_PUBLIC_ALLOW_INDEXING=true.
 */
export function isSearchIndexingEnabled(): boolean {
  return env.NEXT_PUBLIC_ALLOW_INDEXING === "true";
}

