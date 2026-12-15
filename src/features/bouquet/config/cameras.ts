import type {
  CameraPresetConfig,
  CameraPresetId,
  ViewportProfile,
} from "../types/experience";

export const BOUQUET_METRICS = {
  baseY: 0,
  ribbonY: 0.66,
  paperRimY: 1.3,
  crownCenterY: 1.4,
  topY: 1.92,
  visualCenterY: 0.98,
} as const;

export const DESKTOP_CAMERA_PRESETS: Record<
  CameraPresetId,
  CameraPresetConfig
> = {
  opening: {
    id: "opening",
    label: "Opening",
    position: [0.56, 1.24, 6.25],
    target: [0, 0.96, 0],
    fov: 32,
  },
  bouquet: {
    id: "bouquet",
    label: "Bouquet",
    position: [0.42, 1.38, 3.45],
    target: [0.02, 1.1, 0.05],
    fov: 30,
  },
  flower: {
    id: "flower",
    label: "Flower Detail",
    position: [0.16, 1.74, 1.85],
    target: [0.0, 1.36, 0.12],
    fov: 28,
  },
  ribbon: {
    id: "ribbon",
    label: "Ribbon Detail",
    position: [0.22, 0.72, 1.72],
    target: [0.0, 0.62, 0.16],
    fov: 28,
  },
  hero: {
    id: "hero",
    label: "Hero",
    position: [0.48, 1.22, 4.95],
    target: [0.0, 0.98, 0.0],
    fov: 32,
  },
};

export const MOBILE_PORTRAIT_CAMERA_PRESETS: Record<
  CameraPresetId,
  CameraPresetConfig
> = {
  opening: {
    id: "opening",
    label: "Opening",
    position: [0.42, 1.22, 7.6],
    target: [0, 0.96, 0],
    fov: 38,
  },
  bouquet: {
    id: "bouquet",
    label: "Bouquet",
    position: [0.34, 1.44, 4.15],
    target: [0.0, 1.16, 0.06],
    fov: 35,
  },
  flower: {
    id: "flower",
    label: "Flower Detail",
    position: [0.14, 1.78, 2.25],
    target: [0.0, 1.36, 0.1],
    fov: 33,
  },
  ribbon: {
    id: "ribbon",
    label: "Ribbon Detail",
    position: [0.18, 0.72, 2.15],
    target: [0.0, 0.62, 0.16],
    fov: 32,
  },
  hero: {
    id: "hero",
    label: "Hero",
    position: [0.38, 1.2, 5.95],
    target: [0.0, 1.0, 0.0],
    fov: 36,
  },
};

export function resolveCameraPreset(
  presetId: CameraPresetId,
  viewport: ViewportProfile,
): CameraPresetConfig {
  const isPortrait = viewport.orientation === "portrait";
  const base = isPortrait
    ? MOBILE_PORTRAIT_CAMERA_PRESETS[presetId]
    : DESKTOP_CAMERA_PRESETS[presetId];

  if (isPortrait) {
    const aspectDelta = Math.max(0, 0.52 - viewport.aspect);
    const zPullBack = aspectDelta * 4.2;
    return {
      ...base,
      position: [base.position[0], base.position[1], base.position[2] + zPullBack],
    };
  }

  if (viewport.aspect < 1.35) {
    const zPullBack = (1.35 - viewport.aspect) * 1.4;
    return {
      ...base,
      position: [base.position[0], base.position[1], base.position[2] + zPullBack],
    };
  }

  return base;
}

export function isCameraPresetId(
  value: string | null,
): value is CameraPresetId {
  return (
    value === "opening" ||
    value === "bouquet" ||
    value === "flower" ||
    value === "ribbon" ||
    value === "hero"
  );
}

