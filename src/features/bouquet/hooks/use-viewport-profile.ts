"use client";

import { useSyncExternalStore } from "react";

import type { ViewportProfile } from "../types/experience";

export function computeViewportProfile(
  width: number,
  height: number,
): ViewportProfile {
  const safeWidth = Math.max(1, width);
  const safeHeight = Math.max(1, height);
  const aspect = safeWidth / safeHeight;
  const orientation = safeHeight > safeWidth ? "portrait" : "landscape";

  let tier: ViewportProfile["tier"] = "desktop";
  if (safeWidth < 640 || (orientation === "portrait" && safeWidth < 820)) {
    tier = "mobile";
  } else if (safeWidth < 1024) {
    tier = "tablet";
  }

  return {
    width: safeWidth,
    height: safeHeight,
    aspect,
    orientation,
    tier,
    isCompactMobile: safeWidth <= 390 && safeHeight <= 844,
  };
}

const DEFAULT_VIEWPORT = computeViewportProfile(1440, 900);

let cachedViewport: ViewportProfile = DEFAULT_VIEWPORT;

function getViewportSnapshot(): ViewportProfile {
  if (typeof window === "undefined") {
    return DEFAULT_VIEWPORT;
  }
  const width = window.innerWidth;
  const height = window.innerHeight;
  if (cachedViewport.width === width && cachedViewport.height === height) {
    return cachedViewport;
  }
  cachedViewport = computeViewportProfile(width, height);
  return cachedViewport;
}

function getServerViewportSnapshot(): ViewportProfile {
  return DEFAULT_VIEWPORT;
}

function subscribeViewport(callback: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }
  window.addEventListener("resize", callback, { passive: true });
  window.addEventListener("orientationchange", callback, { passive: true });
  return () => {
    window.removeEventListener("resize", callback);
    window.removeEventListener("orientationchange", callback);
  };
}

export function useViewportProfile(): ViewportProfile {
  return useSyncExternalStore(
    subscribeViewport,
    getViewportSnapshot,
    getServerViewportSnapshot,
  );
}

