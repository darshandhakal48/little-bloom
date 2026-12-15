import type { CinematicScenePhase, ExperiencePhase } from "../types/experience";

import { BRAND_CONFIG } from "./brand";

export interface SceneEditorialCopy {
  line: string;
  secondaryLine?: string;
  showWordmark: boolean;
  showSubcaption: boolean;
  showInteractionHint?: boolean;
  placement: "upper" | "lower";
}

export const EDITORIAL_BRAND = {
  title: BRAND_CONFIG.name,
  botanicalCaption: BRAND_CONFIG.botanicalCaption,
} as const;

export const UI_LABELS = {
  skipIntro: "Skip intro",
  skipIntroAria: "Skip cinematic introduction and view bouquet",
  resetView: "Reset view",
  resetViewAria: "Reset bouquet camera to default hero view",
  replay: "Replay",
  replayAria: "Replay cinematic bouquet reveal",
  interactionHint: "Drag to explore · Pinch to get closer",
} as const;

export const SCENE_COPY: Record<
  CinematicScenePhase | "interactive-ready",
  SceneEditorialCopy
> = {
  introduction: {
    line: "Well, hello there. ♡",
    showWordmark: true,
    showSubcaption: false,
    placement: "upper",
  },
  "bouquet-reveal": {
    line: "I made you a little something.",
    showWordmark: true,
    showSubcaption: false,
    placement: "lower",
  },
  "flower-detail": {
    line: "A few pretty things...",
    showWordmark: false,
    showSubcaption: false,
    placement: "lower",
  },
  "ribbon-detail": {
    line: "Made with a little extra care.",
    showWordmark: false,
    showSubcaption: false,
    placement: "upper",
  },
  "hero-reveal": {
    line: "A little something, just for you. ♡",
    showWordmark: true,
    showSubcaption: false,
    placement: "lower",
  },
  "interactive-ready": {
    line: "A little something, just for you. ♡",
    secondaryLine: "Go on, take a closer look. ♡",
    showWordmark: true,
    showSubcaption: false,
    showInteractionHint: true,
    placement: "lower",
  },
};

export function getEditorialCopyForPhase(
  phase: ExperiencePhase,
  reducedMotionStatic = false,
): SceneEditorialCopy | null {
  if (phase === "interactive-ready") {
    if (reducedMotionStatic) {
      return {
        line: "A little something, just for you. ♡",
        secondaryLine: "Go on, take a closer look. ♡",
        showWordmark: true,
        showSubcaption: false,
        showInteractionHint: true,
        placement: "lower",
      };
    }
    return SCENE_COPY["interactive-ready"];
  }

  if (
    phase === "introduction" ||
    phase === "bouquet-reveal" ||
    phase === "flower-detail" ||
    phase === "ribbon-detail" ||
    phase === "hero-reveal"
  ) {
    return SCENE_COPY[phase];
  }

  return null;
}

