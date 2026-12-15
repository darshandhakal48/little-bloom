import type {
  CameraPresetId,
  ExperiencePhase,
  ViewportProfile,
} from "../types/experience";

import { resolveCameraPreset } from "./cameras";

export interface InteractionCameraLimits {
  heroPosition: [number, number, number];
  heroTarget: [number, number, number];
  heroFov: number;
  heroDistance: number;
  minDistance: number;
  maxDistance: number;
  minPolarAngle: number;
  maxPolarAngle: number;
  minAzimuthAngle: number;
  maxAzimuthAngle: number;
  dampingFactor: number;
  rotateSpeed: number;
  zoomSpeed: number;
}

export const RESET_TIMING = {
  minDurationSec: 0.52,
  maxDurationSec: 0.78,
} as const;

export const INTERACTION_HINT_AUTO_HIDE_MS = 6500;

export function distanceBetween(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
): number {
  const dx = a[0] - b[0];
  const dy = a[1] - b[1];
  const dz = a[2] - b[2];
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

export function isInteractionAllowed(
  phase: ExperiencePhase,
  staticInspectPreset: CameraPresetId | null,
): boolean {
  return phase === "interactive-ready" && staticInspectPreset === null;
}

export function resolveInteractionLimits(
  viewport: ViewportProfile,
): InteractionCameraLimits {
  const hero = resolveCameraPreset("hero", viewport);
  const heroDistance = distanceBetween(hero.position, hero.target);
  const isPortrait = viewport.orientation === "portrait";

  const minAzimuthAngle = -1.08;
  const maxAzimuthAngle = 1.26;
  const minPolarAngle = 1.08;
  const maxPolarAngle = 1.72;

  const minDistance = isPortrait ? 2.45 : 2.15;
  const maxDistance = isPortrait
    ? Number((heroDistance + 1.55).toFixed(3))
    : Number((heroDistance + 1.45).toFixed(3));

  return {
    heroPosition: hero.position,
    heroTarget: hero.target,
    heroFov: hero.fov,
    heroDistance: Number(heroDistance.toFixed(4)),
    minDistance,
    maxDistance,
    minPolarAngle,
    maxPolarAngle,
    minAzimuthAngle,
    maxAzimuthAngle,
    dampingFactor: 0.065,
    rotateSpeed: isPortrait ? 0.72 : 0.62,
    zoomSpeed: 0.74,
  };
}

export function calculateResetDuration(
  currentPos: readonly [number, number, number],
  heroPos: readonly [number, number, number],
  reducedMotion: boolean,
): number {
  if (reducedMotion) {
    return 0;
  }
  const dist = distanceBetween(currentPos, heroPos);
  const normalized = Math.max(0, Math.min(1, dist / 6.0));
  return Number(
    (
      RESET_TIMING.minDurationSec +
      normalized * (RESET_TIMING.maxDurationSec - RESET_TIMING.minDurationSec)
    ).toFixed(3),
  );
}

