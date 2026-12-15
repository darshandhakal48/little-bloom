import type {
  CameraPresetId,
  CinematicScenePhase,
  ExperienceAction,
  ExperiencePhase,
  ExperienceState,
} from "../types/experience";

const INTERACTIVE_READY_PHASE = "interactive-ready" as const;
const INTRODUCTION_PHASE = "introduction" as const;

export const CINEMATIC_SCENE_ORDER: readonly CinematicScenePhase[] = [
  INTRODUCTION_PHASE,
  "bouquet-reveal",
  "flower-detail",
  "ribbon-detail",
  "hero-reveal",
] as const;

export const SCENE_TO_CAMERA_PRESET: Record<
  CinematicScenePhase,
  CameraPresetId
> = {
  introduction: "opening",
  "bouquet-reveal": "bouquet",
  "flower-detail": "flower",
  "ribbon-detail": "ribbon",
  "hero-reveal": "hero",
};

export function isCinematicPlaying(phase: ExperiencePhase): boolean {
  return (
    phase === INTRODUCTION_PHASE ||
    phase === "bouquet-reveal" ||
    phase === "flower-detail" ||
    phase === "ribbon-detail" ||
    phase === "hero-reveal"
  );
}

export function isCinematicScenePhase(
  value: string | null,
): value is CinematicScenePhase {
  return (
    value === INTRODUCTION_PHASE ||
    value === "bouquet-reveal" ||
    value === "flower-detail" ||
    value === "ribbon-detail" ||
    value === "hero-reveal"
  );
}

export function createInitialExperienceState(
  initialPreset: CameraPresetId = "opening",
): ExperienceState {
  return {
    phase: "invitation",
    progress: 0,
    assetsReady: false,
    invitationAccepted: false,
    activePreset: initialPreset,
    timelineRunId: 0,
    skipped: false,
    reducedMotionStatic: false,
    staticInspectPreset: null,
    errorMessage: null,
    retryCount: 0,
  };
}

function handleStartLoad(state: ExperienceState): ExperienceState {
  if (
    state.phase === "fallback" ||
    state.phase === "ready" ||
    isCinematicPlaying(state.phase) ||
    state.phase === INTERACTIVE_READY_PHASE
  ) {
    return state;
  }
  if (state.phase === "invitation") {
    return {
      ...state,
      progress: Math.max(state.progress, 5),
      errorMessage: null,
    };
  }
  return {
    ...state,
    phase: "loading",
    progress: Math.max(state.progress, 5),
    errorMessage: null,
  };
}

function handleLoadProgress(
  state: ExperienceState,
  progress: number,
): ExperienceState {
  const clamped = Math.max(0, Math.min(100, Math.round(progress)));
  if (
    state.phase === "ready" ||
    state.phase === "fallback" ||
    state.phase === INTERACTIVE_READY_PHASE ||
    isCinematicPlaying(state.phase)
  ) {
    return state;
  }
  if (state.phase === "invitation") {
    return { ...state, progress: Math.max(state.progress, clamped) };
  }
  return {
    ...state,
    phase: "loading",
    progress: Math.max(state.progress, clamped),
  };
}

function handleLoadComplete(state: ExperienceState): ExperienceState {
  if (
    state.phase === "fallback" ||
    state.phase === "error" ||
    isCinematicPlaying(state.phase) ||
    state.phase === INTERACTIVE_READY_PHASE
  ) {
    return state;
  }
  if (state.phase === "invitation" && !state.staticInspectPreset) {
    return {
      ...state,
      assetsReady: true,
      progress: 100,
      errorMessage: null,
    };
  }
  return {
    ...state,
    phase: "ready",
    assetsReady: true,
    progress: 100,
    errorMessage: null,
  };
}

function handleOpenSurprise(
  state: ExperienceState,
  reducedMotion?: boolean,
): ExperienceState {
  if (state.phase !== "invitation" || state.invitationAccepted) {
    return state;
  }
  if (!state.assetsReady) {
    return {
      ...state,
      phase: "loading",
      invitationAccepted: true,
      progress: Math.max(state.progress, 12),
      errorMessage: null,
    };
  }
  if (reducedMotion) {
    return {
      ...state,
      phase: INTERACTIVE_READY_PHASE,
      invitationAccepted: true,
      activePreset: "hero",
      timelineRunId: state.timelineRunId + 1,
      skipped: false,
      reducedMotionStatic: true,
      staticInspectPreset: null,
    };
  }
  return {
    ...state,
    phase: INTRODUCTION_PHASE,
    invitationAccepted: true,
    activePreset: "opening",
    timelineRunId: state.timelineRunId + 1,
    skipped: false,
    reducedMotionStatic: false,
    staticInspectPreset: null,
  };
}

function handleBeginCinematic(state: ExperienceState): ExperienceState {
  if (state.phase !== "ready" || !state.invitationAccepted) {
    return state;
  }
  return {
    ...state,
    phase: INTRODUCTION_PHASE,
    activePreset: "opening",
    timelineRunId: state.timelineRunId + 1,
    skipped: false,
    reducedMotionStatic: false,
    staticInspectPreset: null,
  };
}

function handleEnterScene(
  state: ExperienceState,
  scene: CinematicScenePhase,
  runId: number,
): ExperienceState {
  if (!isCinematicPlaying(state.phase) || runId !== state.timelineRunId) {
    return state;
  }
  return {
    ...state,
    phase: scene,
    activePreset: SCENE_TO_CAMERA_PRESET[scene],
  };
}

function handleCompleteCinematic(
  state: ExperienceState,
  runId: number,
): ExperienceState {
  if (!isCinematicPlaying(state.phase) || runId !== state.timelineRunId) {
    return state;
  }
  return {
    ...state,
    phase: INTERACTIVE_READY_PHASE,
    activePreset: "hero",
    skipped: false,
  };
}

function handleSkipIntro(state: ExperienceState): ExperienceState {
  if (state.phase !== "ready" && !isCinematicPlaying(state.phase)) {
    return state;
  }
  return {
    ...state,
    phase: INTERACTIVE_READY_PHASE,
    activePreset: "hero",
    timelineRunId: state.timelineRunId + 1,
    skipped: true,
    reducedMotionStatic: false,
  };
}

function handleReplay(state: ExperienceState): ExperienceState {
  if (
    state.phase !== INTERACTIVE_READY_PHASE &&
    state.phase !== "ready" &&
    !isCinematicPlaying(state.phase)
  ) {
    return state;
  }
  return {
    ...state,
    phase: INTRODUCTION_PHASE,
    invitationAccepted: true,
    activePreset: "opening",
    timelineRunId: state.timelineRunId + 1,
    skipped: false,
    reducedMotionStatic: false,
    staticInspectPreset: null,
  };
}

function handleEnterReducedMotionHero(state: ExperienceState): ExperienceState {
  if (state.phase !== "ready" && !isCinematicPlaying(state.phase)) {
    return state;
  }
  return {
    ...state,
    phase: INTERACTIVE_READY_PHASE,
    activePreset: "hero",
    timelineRunId: state.timelineRunId + 1,
    skipped: false,
    reducedMotionStatic: true,
    staticInspectPreset: null,
  };
}

type LoadAction = Extract<
  ExperienceAction,
  {
    type:
      | "START_LOAD"
      | "LOAD_PROGRESS"
      | "LOAD_COMPLETE"
      | "LOAD_ERROR"
      | "RETRY"
      | "WEBGL_UNAVAILABLE";
  }
>;

type CinematicAction = Exclude<ExperienceAction, LoadAction>;

function isLoadAction(action: ExperienceAction): action is LoadAction {
  return (
    action.type === "START_LOAD" ||
    action.type === "LOAD_PROGRESS" ||
    action.type === "LOAD_COMPLETE" ||
    action.type === "LOAD_ERROR" ||
    action.type === "RETRY" ||
    action.type === "WEBGL_UNAVAILABLE"
  );
}

function reduceLoadAction(
  state: ExperienceState,
  action: LoadAction,
): ExperienceState {
  switch (action.type) {
    case "START_LOAD":
      return handleStartLoad(state);
    case "LOAD_PROGRESS":
      return handleLoadProgress(state, action.progress);
    case "LOAD_COMPLETE":
      return handleLoadComplete(state);
    case "LOAD_ERROR":
      return {
        ...state,
        phase: "error",
        errorMessage:
          action.message || "Unable to load the bouquet studio models.",
      };
    case "RETRY":
      return {
        ...state,
        phase: state.invitationAccepted ? "loading" : "invitation",
        assetsReady: false,
        progress: 0,
        errorMessage: null,
        retryCount: state.retryCount + 1,
      };
    case "WEBGL_UNAVAILABLE":
      return {
        ...state,
        phase: "fallback",
        errorMessage:
          action.reason ?? "WebGL is unavailable on this browser or device.",
      };
  }
}

function reduceCinematicAction(
  state: ExperienceState,
  action: CinematicAction,
): ExperienceState {
  switch (action.type) {
    case "OPEN_SURPRISE":
      return handleOpenSurprise(state, action.reducedMotion);
    case "BEGIN_CINEMATIC":
      return handleBeginCinematic(state);
    case "ENTER_SCENE":
      return handleEnterScene(state, action.scene, action.runId);
    case "COMPLETE_CINEMATIC":
      return handleCompleteCinematic(state, action.runId);
    case "SKIP_INTRO":
      return handleSkipIntro(state);
    case "REPLAY":
      return handleReplay(state);
    case "ENTER_REDUCED_MOTION_HERO":
      return handleEnterReducedMotionHero(state);
    case "ENTER_STATIC_INSPECT":
      if (state.phase === "fallback" || state.phase === "error") {
        return state;
      }
      return {
        ...state,
        phase: state.assetsReady ? "ready" : "loading",
        invitationAccepted: true,
        activePreset: action.preset,
        timelineRunId: state.timelineRunId + 1,
        staticInspectPreset: action.preset,
      };
    case "SET_CAMERA_PRESET":
      return { ...state, activePreset: action.preset };
  }
}

export function experienceReducer(
  state: ExperienceState,
  action: ExperienceAction,
): ExperienceState {
  if (isLoadAction(action)) {
    return reduceLoadAction(state, action);
  }
  return reduceCinematicAction(state, action);
}

