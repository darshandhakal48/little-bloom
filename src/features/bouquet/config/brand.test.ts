import { describe, expect, it, vi } from "vitest";

import {
  BRAND_CONFIG,
  formatSenderSignature,
  INVITATION_COPY,
  SENDER_CONFIG,
  SEO_CONFIG,
} from "./brand";

function setEnvVar(key: string, value: string | undefined): void {
  if (value === undefined) {
    Reflect.deleteProperty(process.env, key);
  } else {
    Reflect.set(process.env, key, value);
  }
}

describe("A Little Bloom central brand, sender & SEO configuration", () => {
  it("configures A Little Bloom identity and Darshan Dhakal sender attribution centrally", () => {
    expect(BRAND_CONFIG.name).toBe("A Little Bloom");
    expect(SEO_CONFIG.siteName).toBe("A Little Bloom");
    expect(SEO_CONFIG.title).toContain("A Little Bloom");
    expect(BRAND_CONFIG.ogImageWidth).toBe(1200);
    expect(BRAND_CONFIG.ogImageHeight).toBe(630);

    expect(SENDER_CONFIG.name).toBe("Darshan Dhakal");
    expect(SENDER_CONFIG.prefix).toBe("Delivered with a little love by");
    expect(formatSenderSignature()).toBe("Darshan Dhakal ♡");

    expect(INVITATION_COPY.ctaLabel).toBe("Open your little surprise ♡");
    expect(INVITATION_COPY.headlineFull).toBe(
      "A little something, just for you. ♡",
    );
  });

  it("never fabricates a domain and respects configurable indexing", async () => {
    const prevSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;
    const prevAppUrl = process.env.APP_URL;
    const prevIndex = process.env.NEXT_PUBLIC_ALLOW_INDEXING;

    try {
      setEnvVar("NEXT_PUBLIC_SITE_URL", undefined);
      setEnvVar("APP_URL", "MY_APP_URL");
      vi.resetModules();
      let mod = await import("./brand");
      expect(mod.resolveSiteOrigin()).toBeNull();

      setEnvVar("NEXT_PUBLIC_SITE_URL", "https://alittlebloom.gift/extra/path");
      vi.resetModules();
      mod = await import("./brand");
      expect(mod.resolveSiteOrigin()).toBe("https://alittlebloom.gift");

      setEnvVar("NEXT_PUBLIC_ALLOW_INDEXING", undefined);
      vi.resetModules();
      mod = await import("./brand");
      expect(mod.isSearchIndexingEnabled()).toBe(false);

      setEnvVar("NEXT_PUBLIC_ALLOW_INDEXING", "true");
      vi.resetModules();
      mod = await import("./brand");
      expect(mod.isSearchIndexingEnabled()).toBe(true);
    } finally {
      setEnvVar("NEXT_PUBLIC_SITE_URL", prevSiteUrl);
      setEnvVar("APP_URL", prevAppUrl);
      setEnvVar("NEXT_PUBLIC_ALLOW_INDEXING", prevIndex);
      vi.resetModules();
    }
  });
});
