"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  useSyncExternalStore,
  type Dispatch,
  type JSX,
  type ReactNode,
  type RefObject,
} from "react";

import { isCameraPresetId } from "../../config/cameras";
import { useAdaptiveQuality } from "../../hooks/use-adaptive-quality";
import { useReducedMotion } from "../../hooks/use-reduced-motion";
import { useViewportProfile } from "../../hooks/use-viewport-profile";
import {
  useWebGLSupport,
  type WebGLSupportState,
} from "../../hooks/use-webgl-support";
import {
  createInitialExperienceState,
  experienceReducer,
} from "../../timeline/experience-state-machine";
import type {
  CameraPresetId,
  ExperienceAction,
  ExperienceState,
  QualityProfile,
  ViewportProfile,
} from "../../types/experience";

interface ExperienceContextValue {
  state: ExperienceState;
  dispatch: Dispatch<ExperienceAction>;
  viewport: ViewportProfile;
  quality: QualityProfile;
  reducedMotion: boolean;
  webgl: WebGLSupportState;
  veilRef: RefObject<HTMLDivElement | null>;
  resetRequestCount: number;
  hasInteracted: boolean;
  markInteracted: () => void;
  openSurprise: () => void;
  setCameraPreset: (preset: CameraPresetId) => void;
  skipIntro: () => void;
  replay: () => void;
  resetView: () => void;
  retry: () => void;
}

const ExperienceContext = createContext<ExperienceContextValue | null>(null);

function subscribeUrl(): () => void {
  return () => {};
}

function getFallbackParamSnapshot(): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  return (
    new URLSearchParams(window.location.search).get("fallback") === "webgl"
  );
}

function getFallbackServerSnapshot(): boolean {
  return false;
}

export function ExperienceProvider({
  children,
}: {
  children: ReactNode;
}): JSX.Element {
  const forceFallback = useSyncExternalStore(
    subscribeUrl,
    getFallbackParamSnapshot,
    getFallbackServerSnapshot,
  );

  const veilRef = useRef<HTMLDivElement | null>(null);
  const [resetRequestCount, setResetRequestCount] = useState(0);
  const [hasInteracted, setHasInteracted] = useState(false);

  const [state, dispatch] = useReducer(
    experienceReducer,
    "opening",
    createInitialExperienceState,
  );

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    const params = new URLSearchParams(window.location.search);
    const camParam = params.get("camera");
    if (isCameraPresetId(camParam)) {
      dispatch({ type: "ENTER_STATIC_INSPECT", preset: camParam });
    }
  }, []);

  const viewport = useViewportProfile();
  const reducedMotion = useReducedMotion();
  const webgl = useWebGLSupport(forceFallback);
  const quality = useAdaptiveQuality({
    isSoftwareGl: webgl.isSoftwareGl,
    viewport,
    reducedMotion,
  });

  useEffect(() => {
    if (!webgl.checked) {
      return;
    }
    if (!webgl.supported) {
      dispatch({
        type: "WEBGL_UNAVAILABLE",
        reason: forceFallback
          ? "Fallback preview requested."
          : "WebGL graphics acceleration is unavailable on this browser.",
      });
    } else if (state.phase === "initializing" || state.phase === "invitation") {
      dispatch({ type: "START_LOAD" });
    }
  }, [webgl.checked, webgl.supported, forceFallback, state.phase]);

  const openSurprise = useCallback(() => {
    dispatch({ type: "OPEN_SURPRISE", reducedMotion });
  }, [reducedMotion]);

  const setCameraPreset = useCallback((preset: CameraPresetId) => {
    dispatch({ type: "SET_CAMERA_PRESET", preset });
  }, []);

  const skipIntro = useCallback(() => {
    dispatch({ type: "SKIP_INTRO" });
  }, []);

  const replay = useCallback(() => {
    setHasInteracted(false);
    dispatch({ type: "REPLAY" });
  }, []);

  const resetView = useCallback(() => {
    setResetRequestCount((c) => c + 1);
  }, []);

  const markInteracted = useCallback(() => {
    setHasInteracted(true);
  }, []);

  const retry = useCallback(() => {
    dispatch({ type: "RETRY" });
  }, []);

  const value = useMemo<ExperienceContextValue>(
    () => ({
      state,
      dispatch,
      viewport,
      quality,
      reducedMotion,
      webgl,
      veilRef,
      resetRequestCount,
      hasInteracted,
      markInteracted,
      openSurprise,
      setCameraPreset,
      skipIntro,
      replay,
      resetView,
      retry,
    }),
    [
      state,
      viewport,
      quality,
      reducedMotion,
      webgl,
      resetRequestCount,
      hasInteracted,
      markInteracted,
      openSurprise,
      setCameraPreset,
      skipIntro,
      replay,
      resetView,
      retry,
    ],
  );

  return (
    <ExperienceContext.Provider value={value}>
      {children}
    </ExperienceContext.Provider>
  );
}

export function useExperience(): ExperienceContextValue {
  const ctx = useContext(ExperienceContext);
  if (!ctx) {
    throw new Error("useExperience must be used inside ExperienceProvider");
  }
  return ctx;
}

