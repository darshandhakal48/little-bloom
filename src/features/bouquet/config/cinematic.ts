import type { CinematicScenePhase } from "../types/experience";

export interface StudioLightRigValues {
  exposure: number;
  hemiIntensity: number;
  keyIntensity: number;
  fillIntensity: number;
  rimIntensity: number;
  veilOpacity: number;
}

/**
 * Exact approved Phase 2 studio lighting defaults — restored at hero reveal,
 * skip intro, reduced motion, and interactive-ready.
 */
export const PHASE2_APPROVED_LIGHTING: StudioLightRigValues = {
  exposure: 1.02,
  hemiIntensity: 0.72,
  keyIntensity: 1.92,
  fillIntensity: 0.44,
  rimIntensity: 0.86,
  veilOpacity: 0,
};

export interface CinematicSceneTiming {
  scene: CinematicScenePhase;
  start: number;
  duration: number;
  inspectTime: number;
}

export const CINEMATIC_TIMINGS: readonly CinematicSceneTiming[] = [
  {
    scene: "introduction",
    start: 0.0,
    duration: 1.7,
    inspectTime: 0.55,
  },
  {
    scene: "bouquet-reveal",
    start: 1.7,
    duration: 2.2,
    inspectTime: 3.35,
  },
  {
    scene: "flower-detail",
    start: 3.9,
    duration: 3.0,
    inspectTime: 5.75,
  },
  {
    scene: "ribbon-detail",
    start: 6.9,
    duration: 2.5,
    inspectTime: 8.35,
  },
  {
    scene: "hero-reveal",
    start: 9.4,
    duration: 3.2,
    inspectTime: 12.1,
  },
] as const;

export const CINEMATIC_TOTAL_DURATION = 12.6;

export function getInspectTimeForScene(
  scene: CinematicScenePhase | "interactive-ready",
): number {
  if (scene === "interactive-ready") {
    return CINEMATIC_TOTAL_DURATION;
  }
  const found = CINEMATIC_TIMINGS.find((entry) => entry.scene === scene);
  return found ? found.inspectTime : CINEMATIC_TOTAL_DURATION;
}

