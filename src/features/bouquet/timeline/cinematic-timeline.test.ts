import { describe, expect, it, vi } from "vitest";

import { resolveCameraPreset } from "../config/cameras";
import {
  CINEMATIC_TOTAL_DURATION,
  PHASE2_APPROVED_LIGHTING,
} from "../config/cinematic";
import type { CinematicScenePhase, ViewportProfile } from "../types/experience";

import { buildCinematicKeyframes, createHeroRigState } from "./cinematic-config";
import { createCinematicTimeline } from "./cinematic-timeline";

const DESKTOP_VIEWPORT: ViewportProfile = {
  width: 1440,
  height: 900,
  aspect: 1440 / 900,
  orientation: "landscape",
  tier: "desktop",
  isCompactMobile: false,
};

const MOBILE_VIEWPORTS: ViewportProfile[] = [
  {
    width: 390,
    height: 844,
    aspect: 390 / 844,
    orientation: "portrait",
    tier: "mobile",
    isCompactMobile: false,
  },
  {
    width: 375,
    height: 812,
    aspect: 375 / 812,
    orientation: "portrait",
    tier: "mobile",
    isCompactMobile: true,
  },
  {
    width: 430,
    height: 932,
    aspect: 430 / 932,
    orientation: "portrait",
    tier: "mobile",
    isCompactMobile: false,
  },
];

describe("Phase 3 cinematicTimeline and keyframes", () => {
  it("matches the locked Phase 2 hero camera and lighting identically at completion on desktop and mobile", () => {
    for (const vp of [DESKTOP_VIEWPORT, ...MOBILE_VIEWPORTS]) {
      const kf = buildCinematicKeyframes(vp);
      const lockedHero = resolveCameraPreset("hero", vp);

      expect(kf.heroFinal.camX).toBeCloseTo(lockedHero.position[0], 5);
      expect(kf.heroFinal.camY).toBeCloseTo(lockedHero.position[1], 5);
      expect(kf.heroFinal.camZ).toBeCloseTo(lockedHero.position[2], 5);
      expect(kf.heroFinal.targetX).toBeCloseTo(lockedHero.target[0], 5);
      expect(kf.heroFinal.targetY).toBeCloseTo(lockedHero.target[1], 5);
      expect(kf.heroFinal.targetZ).toBeCloseTo(lockedHero.target[2], 5);
      expect(kf.heroFinal.fov).toBeCloseTo(lockedHero.fov, 5);
      expect(kf.heroFinal.exposure).toBe(PHASE2_APPROVED_LIGHTING.exposure);
      expect(kf.heroFinal.keyIntensity).toBe(
        PHASE2_APPROVED_LIGHTING.keyIntensity,
      );
      expect(kf.heroFinal.fillIntensity).toBe(
        PHASE2_APPROVED_LIGHTING.fillIntensity,
      );
      expect(kf.heroFinal.rimIntensity).toBe(
        PHASE2_APPROVED_LIGHTING.rimIntensity,
      );
      expect(kf.heroFinal.veilOpacity).toBe(0);
    }
  });

  it("maintains collision-free exterior camera clearance across the entire timeline", () => {
    const scenes: CinematicScenePhase[] = [];
    const onComplete = vi.fn();

    const built = createCinematicTimeline(DESKTOP_VIEWPORT, {
      onUpdate: () => {},
      onSceneChange: (scene) => scenes.push(scene),
      onComplete,
    });

    expect(built.timeline.duration()).toBeCloseTo(CINEMATIC_TOTAL_DURATION, 2);

    for (let t = 0; t <= CINEMATIC_TOTAL_DURATION; t += 0.25) {
      built.timeline.time(t, false);
      expect(built.rig.camZ).toBeGreaterThanOrEqual(1.75);
      expect(built.rig.fov).toBeGreaterThanOrEqual(27);
      expect(built.rig.fov).toBeLessThanOrEqual(33);
    }

    built.timeline.time(CINEMATIC_TOTAL_DURATION, false);
    const expectedHero = createHeroRigState(DESKTOP_VIEWPORT);
    expect(built.rig.camX).toBeCloseTo(expectedHero.camX, 4);
    expect(built.rig.camY).toBeCloseTo(expectedHero.camY, 4);
    expect(built.rig.camZ).toBeCloseTo(expectedHero.camZ, 4);

    expect(scenes).toEqual([
      "introduction",
      "bouquet-reveal",
      "flower-detail",
      "ribbon-detail",
      "hero-reveal",
    ]);

    built.destroy();
  });

  it("snapToHero kills the active timeline and restores exact Phase 2 hero rig immediately", () => {
    let lastRig = createHeroRigState(DESKTOP_VIEWPORT);
    const built = createCinematicTimeline(DESKTOP_VIEWPORT, {
      onUpdate: (rig) => {
        lastRig = { ...rig };
      },
      onSceneChange: () => {},
      onComplete: () => {},
    });

    built.seekSilently(5.2);
    expect(lastRig.camZ).toBeLessThan(2.5);

    built.snapToHero();
    const expectedHero = createHeroRigState(DESKTOP_VIEWPORT);
    expect(built.timeline.isActive()).toBe(false);
    expect(lastRig.camX).toBeCloseTo(expectedHero.camX, 5);
    expect(lastRig.camY).toBeCloseTo(expectedHero.camY, 5);
    expect(lastRig.camZ).toBeCloseTo(expectedHero.camZ, 5);
    expect(lastRig.exposure).toBe(PHASE2_APPROVED_LIGHTING.exposure);
    expect(lastRig.veilOpacity).toBe(0);
  });
});

