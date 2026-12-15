import { describe, expect, it } from "vitest";

import type { ExperiencePhase, ViewportProfile } from "../types/experience";

import { resolveCameraPreset } from "./cameras";
import {
  calculateResetDuration,
  isInteractionAllowed,
  RESET_TIMING,
  resolveInteractionLimits,
} from "./interaction";

const DESKTOP: ViewportProfile = {
  width: 1440,
  height: 900,
  aspect: 1440 / 900,
  orientation: "landscape",
  tier: "desktop",
  isCompactMobile: false,
};

const MOBILE_390: ViewportProfile = {
  width: 390,
  height: 844,
  aspect: 390 / 844,
  orientation: "portrait",
  tier: "mobile",
  isCompactMobile: false,
};

const MOBILE_375: ViewportProfile = {
  width: 375,
  height: 812,
  aspect: 375 / 812,
  orientation: "portrait",
  tier: "mobile",
  isCompactMobile: true,
};

describe("Phase 4 interaction configuration & camera handoff rules", () => {
  it("enables interactive controls ONLY in interactive-ready (disabled during intro, reveal, loading, error, fallback, and static inspect)", () => {
    const disabledPhases: ExperiencePhase[] = [
      "initializing",
      "invitation",
      "loading",
      "ready",
      "introduction",
      "bouquet-reveal",
      "flower-detail",
      "ribbon-detail",
      "hero-reveal",
      "error",
      "fallback",
    ];

    for (const phase of disabledPhases) {
      expect(isInteractionAllowed(phase, null)).toBe(false);
    }

    expect(isInteractionAllowed("interactive-ready", null)).toBe(true);
    expect(isInteractionAllowed("interactive-ready", "hero")).toBe(false);
  });

  it("anchors interaction hero pose identically to locked Phase 2 hero preset with safe clip-free zoom and polar limits", () => {
    for (const vp of [DESKTOP, MOBILE_390, MOBILE_375]) {
      const hero = resolveCameraPreset("hero", vp);
      const limits = resolveInteractionLimits(vp);

      expect(limits.heroPosition).toEqual(hero.position);
      expect(limits.heroTarget).toEqual(hero.target);
      expect(limits.heroFov).toBe(hero.fov);

      expect(limits.minDistance).toBeGreaterThanOrEqual(2.15);
      expect(limits.minDistance).toBeLessThan(limits.heroDistance);
      expect(limits.maxDistance).toBeGreaterThan(limits.heroDistance);

      expect(limits.minPolarAngle).toBeGreaterThanOrEqual(1.0);
      expect(limits.maxPolarAngle).toBeLessThanOrEqual(1.78);
      expect(limits.minPolarAngle).toBeLessThan(limits.maxPolarAngle);

      const heroAzimuth = Math.atan2(
        hero.position[0] - hero.target[0],
        hero.position[2] - hero.target[2],
      );
      expect(limits.minAzimuthAngle).toBeGreaterThan(-Math.PI);
      expect(limits.maxAzimuthAngle).toBeLessThan(Math.PI);
      expect(limits.minAzimuthAngle).toBeLessThan(heroAzimuth);
      expect(limits.maxAzimuthAngle).toBeGreaterThan(heroAzimuth);
    }
  });

  it("scales reset duration within 520–780ms and returns 0ms when reduced motion is enabled", () => {
    const hero: [number, number, number] = [0.48, 1.22, 4.95];

    const nearDur = calculateResetDuration([0.6, 1.22, 4.8], hero, false);
    const farDur = calculateResetDuration([-3.8, 1.8, -2.5], hero, false);
    const reducedDur = calculateResetDuration([-3.8, 1.8, -2.5], hero, true);

    expect(nearDur).toBeGreaterThanOrEqual(RESET_TIMING.minDurationSec);
    expect(nearDur).toBeLessThanOrEqual(RESET_TIMING.maxDurationSec);
    expect(farDur).toBeGreaterThan(nearDur);
    expect(farDur).toBeLessThanOrEqual(RESET_TIMING.maxDurationSec);
    expect(reducedDur).toBe(0);
  });
});

