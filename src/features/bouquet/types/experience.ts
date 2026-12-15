export type CinematicScenePhase =
  | "introduction"
  | "bouquet-reveal"
  | "flower-detail"
  | "ribbon-detail"
  | "hero-reveal";

export type ExperiencePhase =
  | "initializing"
  | "invitation"
  | "loading"
  | "ready"
  | CinematicScenePhase
  | "interactive-ready"
  | "error"
  | "fallback";

export type CameraPresetId =
  | "opening"
  | "bouquet"
  | "flower"
  | "ribbon"
  | "hero";

export type ViewportTier = "mobile" | "tablet" | "desktop";
export type ViewportOrientation = "portrait" | "landscape";

export interface ViewportProfile {
  width: number;
  height: number;
  aspect: number;
  orientation: ViewportOrientation;
  tier: ViewportTier;
  isCompactMobile: boolean;
}

export type QualityTier = "low" | "medium" | "high";

export interface QualityProfile {
  tier: QualityTier;
  dpr: [number, number];
  shadows: boolean;
  shadowMapSize: number;
  antialias: boolean;
  envIntensity: number;
  isSoftwareGl: boolean;
}

export interface CameraPresetConfig {
  id: CameraPresetId;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
}

export interface ExperienceState {
  phase: ExperiencePhase;
  progress: number;
  assetsReady: boolean;
  invitationAccepted: boolean;
  activePreset: CameraPresetId;
  timelineRunId: number;
  skipped: boolean;
  reducedMotionStatic: boolean;
  staticInspectPreset: CameraPresetId | null;
  errorMessage: string | null;
  retryCount: number;
}

export type ExperienceAction =
  | { type: "START_LOAD" }
  | { type: "LOAD_PROGRESS"; progress: number }
  | { type: "LOAD_COMPLETE" }
  | { type: "OPEN_SURPRISE"; reducedMotion?: boolean }
  | { type: "BEGIN_CINEMATIC" }
  | { type: "ENTER_SCENE"; scene: CinematicScenePhase; runId: number }
  | { type: "COMPLETE_CINEMATIC"; runId: number }
  | { type: "SKIP_INTRO" }
  | { type: "REPLAY" }
  | { type: "ENTER_REDUCED_MOTION_HERO" }
  | { type: "ENTER_STATIC_INSPECT"; preset: CameraPresetId }
  | { type: "LOAD_ERROR"; message: string }
  | { type: "RETRY" }
  | { type: "WEBGL_UNAVAILABLE"; reason?: string }
  | { type: "SET_CAMERA_PRESET"; preset: CameraPresetId };

