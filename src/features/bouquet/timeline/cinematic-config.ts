import { resolveCameraPreset } from "../config/cameras";
import {
  PHASE2_APPROVED_LIGHTING,
  type StudioLightRigValues,
} from "../config/cinematic";
import type { ViewportProfile } from "../types/experience";

export interface CinematicRigState {
  camX: number;
  camY: number;
  camZ: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  fov: number;
  exposure: number;
  hemiIntensity: number;
  keyIntensity: number;
  fillIntensity: number;
  rimIntensity: number;
  veilOpacity: number;
}

export interface ResolvedCinematicKeyframes {
  openingStart: CinematicRigState;
  openingDrift: CinematicRigState;
  bouquetReveal: CinematicRigState;
  flowerEntry: CinematicRigState;
  flowerDrift: CinematicRigState;
  ribbonEntry: CinematicRigState;
  ribbonDrift: CinematicRigState;
  heroFinal: CinematicRigState;
}

function fromPreset(
  position: [number, number, number],
  target: [number, number, number],
  fov: number,
  lighting: Partial<StudioLightRigValues> = {},
): CinematicRigState {
  return {
    camX: position[0],
    camY: position[1],
    camZ: position[2],
    targetX: target[0],
    targetY: target[1],
    targetZ: target[2],
    fov,
    exposure: lighting.exposure ?? PHASE2_APPROVED_LIGHTING.exposure,
    hemiIntensity:
      lighting.hemiIntensity ?? PHASE2_APPROVED_LIGHTING.hemiIntensity,
    keyIntensity:
      lighting.keyIntensity ?? PHASE2_APPROVED_LIGHTING.keyIntensity,
    fillIntensity:
      lighting.fillIntensity ?? PHASE2_APPROVED_LIGHTING.fillIntensity,
    rimIntensity:
      lighting.rimIntensity ?? PHASE2_APPROVED_LIGHTING.rimIntensity,
    veilOpacity: lighting.veilOpacity ?? PHASE2_APPROVED_LIGHTING.veilOpacity,
  };
}

function buildOpeningKeyframes(viewport: ViewportProfile): {
  openingStart: CinematicRigState;
  openingDrift: CinematicRigState;
} {
  const opening = resolveCameraPreset("opening", viewport);
  const isPortrait = viewport.orientation === "portrait";

  const openingStart = fromPreset(
    opening.position,
    opening.target,
    opening.fov,
    {
      exposure: 0.99,
      hemiIntensity: 0.76,
      keyIntensity: 1.78,
      fillIntensity: 0.48,
      rimIntensity: 0.78,
      veilOpacity: 0.46,
    },
  );

  const openingDrift = fromPreset(
    [
      opening.position[0] * 0.92,
      opening.position[1] + 0.04,
      opening.position[2] - (isPortrait ? 0.75 : 0.68),
    ],
    [opening.target[0], opening.target[1] + 0.03, opening.target[2]],
    opening.fov - 0.3,
    {
      exposure: 1.0,
      hemiIntensity: 0.74,
      keyIntensity: 1.84,
      fillIntensity: 0.46,
      rimIntensity: 0.82,
      veilOpacity: 0.14,
    },
  );

  return { openingStart, openingDrift };
}

function buildFlowerKeyframes(viewport: ViewportProfile): {
  flowerEntry: CinematicRigState;
  flowerDrift: CinematicRigState;
} {
  const flower = resolveCameraPreset("flower", viewport);
  const isPortrait = viewport.orientation === "portrait";

  const flowerEntry = fromPreset(
    [
      isPortrait ? -0.14 : -0.18,
      flower.position[1] - 0.02,
      Math.max(flower.position[2] + (isPortrait ? 0.18 : 0.16), 1.94),
    ],
    [0.02, flower.target[1] + 0.02, flower.target[2]],
    flower.fov,
    {
      exposure: 1.03,
      hemiIntensity: 0.74,
      keyIntensity: 1.96,
      fillIntensity: 0.46,
      rimIntensity: 1.04,
      veilOpacity: 0,
    },
  );

  const flowerDrift = fromPreset(
    [
      isPortrait ? 0.15 : 0.2,
      flower.position[1] - 0.05,
      Math.max(flower.position[2] + (isPortrait ? 0.14 : 0.12), 1.92),
    ],
    [-0.02, flower.target[1], flower.target[2]],
    flower.fov,
    {
      exposure: 1.03,
      hemiIntensity: 0.74,
      keyIntensity: 1.94,
      fillIntensity: 0.48,
      rimIntensity: 1.02,
      veilOpacity: 0,
    },
  );

  return { flowerEntry, flowerDrift };
}

function buildRibbonKeyframes(viewport: ViewportProfile): {
  ribbonEntry: CinematicRigState;
  ribbonDrift: CinematicRigState;
} {
  const ribbon = resolveCameraPreset("ribbon", viewport);
  const isPortrait = viewport.orientation === "portrait";

  const ribbonEntry = fromPreset(
    [
      isPortrait ? 0.18 : 0.24,
      isPortrait ? 0.62 : ribbon.position[1] + 0.02,
      Math.max(
        isPortrait ? ribbon.position[2] - 0.1 : ribbon.position[2] + 0.12,
        1.82,
      ),
    ],
    [ribbon.target[0], isPortrait ? 0.54 : ribbon.target[1], ribbon.target[2]],
    ribbon.fov,
    {
      exposure: 1.02,
      hemiIntensity: 0.72,
      keyIntensity: 1.86,
      fillIntensity: 0.56,
      rimIntensity: 0.9,
      veilOpacity: 0,
    },
  );

  const ribbonDrift = fromPreset(
    [
      isPortrait ? -0.14 : -0.16,
      isPortrait ? 0.58 : ribbon.position[1] - 0.03,
      Math.max(
        isPortrait ? ribbon.position[2] - 0.14 : ribbon.position[2] + 0.1,
        1.8,
      ),
    ],
    [
      ribbon.target[0],
      isPortrait ? 0.52 : ribbon.target[1] - 0.01,
      ribbon.target[2],
    ],
    ribbon.fov,
    {
      exposure: 1.02,
      hemiIntensity: 0.72,
      keyIntensity: 1.88,
      fillIntensity: 0.54,
      rimIntensity: 0.88,
      veilOpacity: 0,
    },
  );

  return { ribbonEntry, ribbonDrift };
}

/**
 * Builds responsive, collision-free camera & lighting keyframes anchored to the
 * approved Phase 2 camera presets so the final hero frame matches Phase 2 identically.
 */
export function buildCinematicKeyframes(
  viewport: ViewportProfile,
): ResolvedCinematicKeyframes {
  const bouquet = resolveCameraPreset("bouquet", viewport);
  const { openingStart, openingDrift } = buildOpeningKeyframes(viewport);
  const { flowerEntry, flowerDrift } = buildFlowerKeyframes(viewport);
  const { ribbonEntry, ribbonDrift } = buildRibbonKeyframes(viewport);

  const bouquetReveal = fromPreset(
    bouquet.position,
    bouquet.target,
    bouquet.fov,
    {
      ...PHASE2_APPROVED_LIGHTING,
      veilOpacity: 0,
    },
  );

  return {
    openingStart,
    openingDrift,
    bouquetReveal,
    flowerEntry,
    flowerDrift,
    ribbonEntry,
    ribbonDrift,
    heroFinal: createHeroRigState(viewport),
  };
}

export function createHeroRigState(
  viewport: ViewportProfile,
): CinematicRigState {
  const hero = resolveCameraPreset("hero", viewport);
  return fromPreset(
    hero.position,
    hero.target,
    hero.fov,
    PHASE2_APPROVED_LIGHTING,
  );
}

