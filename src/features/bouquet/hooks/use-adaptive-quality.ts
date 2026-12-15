"use client";

import { useMemo } from "react";

import { resolveQualityProfile } from "../config/quality";
import type { QualityProfile, ViewportProfile } from "../types/experience";

interface NavigatorWithCapabilities extends Navigator {
  deviceMemory?: number;
}

export function useAdaptiveQuality(params: {
  isSoftwareGl: boolean;
  viewport: ViewportProfile;
  reducedMotion: boolean;
}): QualityProfile {
  const { isSoftwareGl, viewport, reducedMotion } = params;
  const isMobile = viewport.tier === "mobile";

  return useMemo(() => {
    const nav =
      typeof navigator !== "undefined"
        ? (navigator as NavigatorWithCapabilities)
        : undefined;

    return resolveQualityProfile({
      isSoftwareGl,
      isMobile,
      deviceMemory: nav?.deviceMemory,
      hardwareConcurrency: nav?.hardwareConcurrency,
      reducedMotion,
    });
  }, [isSoftwareGl, isMobile, reducedMotion]);
}

