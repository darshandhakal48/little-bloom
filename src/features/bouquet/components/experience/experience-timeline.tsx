"use client";

import { useThree, type RootState } from "@react-three/fiber";
import { useEffect, useRef, type Dispatch, type RefObject } from "react";
import * as THREE from "three";

import {
  CINEMATIC_TOTAL_DURATION,
  getInspectTimeForScene,
} from "../../config/cinematic";
import { STUDIO_LIGHT_NAMES } from "../../scene/studio/studio-lighting";
import {
  createHeroRigState,
  type CinematicRigState,
} from "../../timeline/cinematic-config";
import {
  createCinematicTimeline,
  type BuiltCinematicTimeline,
} from "../../timeline/cinematic-timeline";
import { isCinematicPlaying } from "../../timeline/experience-state-machine";
import type {
  CinematicScenePhase,
  ExperienceAction,
  ExperienceState,
  ViewportProfile,
} from "../../types/experience";

import { useExperience } from "./experience-provider";

declare global {
  interface Window {
    __BLOOM_CINEMATIC__?: {
      seekToScene: (scene: CinematicScenePhase | "interactive-ready") => void;
      seekToTime: (seconds: number) => void;
      skip: () => void;
      replay: () => void;
      getStatus: () => {
        phase: string;
        assetsReady: boolean;
        invitationAccepted: boolean;
        timelineRunId: number;
        time: number;
        duration: number;
        timelineActive: boolean;
        cameraPosition: [number, number, number];
        fov: number;
        exposure: number;
      };
    };
  }
}

function applyLightingAndVeil(params: {
  scene: THREE.Scene;
  gl: THREE.WebGLRenderer;
  veilEl: HTMLDivElement | null;
  rig: Readonly<CinematicRigState>;
}): void {
  const { scene, gl, veilEl, rig } = params;
  gl.toneMappingExposure = rig.exposure;

  const lightMap: ReadonlyArray<[string, number]> = [
    [STUDIO_LIGHT_NAMES.hemi, rig.hemiIntensity],
    [STUDIO_LIGHT_NAMES.key, rig.keyIntensity],
    [STUDIO_LIGHT_NAMES.fill, rig.fillIntensity],
    [STUDIO_LIGHT_NAMES.rim, rig.rimIntensity],
  ];

  for (const [name, intensity] of lightMap) {
    const light = scene.getObjectByName(name);
    if (light instanceof THREE.Light) {
      light.intensity = intensity;
    }
  }

  if (veilEl) {
    veilEl.style.opacity = String(Math.max(0, Math.min(1, rig.veilOpacity)));
  }
}

function applyRigToScene(params: {
  scene: THREE.Scene;
  camera: THREE.Camera;
  gl: THREE.WebGLRenderer;
  veilEl: HTMLDivElement | null;
  rig: Readonly<CinematicRigState>;
}): void {
  const { scene, camera, gl, veilEl, rig } = params;
  camera.position.set(rig.camX, rig.camY, rig.camZ);
  camera.lookAt(rig.targetX, rig.targetY, rig.targetZ);

  if (camera instanceof THREE.PerspectiveCamera) {
    camera.fov = rig.fov;
    camera.near = 0.08;
    camera.far = 60;
    camera.updateProjectionMatrix();
  }

  applyLightingAndVeil({ scene, gl, veilEl, rig });
}

function buildTimelineForRun(params: {
  viewport: ViewportProfile;
  get: () => RootState;
  veilRef: RefObject<HTMLDivElement | null>;
  dispatch: Dispatch<ExperienceAction>;
  activeRunId: number;
  isSoftwareGlRef: RefObject<boolean>;
  lastDrawMsRef: RefObject<number>;
  throttleSoftwareGl: boolean;
}): BuiltCinematicTimeline {
  const {
    viewport,
    get,
    veilRef,
    dispatch,
    activeRunId,
    isSoftwareGlRef,
    lastDrawMsRef,
    throttleSoftwareGl,
  } = params;

  return createCinematicTimeline(viewport, {
    onUpdate: (rig) => {
      const ctx = get();
      applyRigToScene({
        scene: ctx.scene,
        camera: ctx.camera,
        gl: ctx.gl,
        veilEl: veilRef.current,
        rig,
      });
      if (throttleSoftwareGl && isSoftwareGlRef.current) {
        const now = performance.now();
        if (now - lastDrawMsRef.current < 90) {
          return;
        }
        lastDrawMsRef.current = now;
      }
      ctx.invalidate();
    },
    onSceneChange: (scenePhase) => {
      lastDrawMsRef.current = 0;
      dispatch({ type: "ENTER_SCENE", scene: scenePhase, runId: activeRunId });
    },
    onComplete: () => {
      lastDrawMsRef.current = 0;
      get().invalidate();
      dispatch({ type: "COMPLETE_CINEMATIC", runId: activeRunId });
    },
  });
}

function registerCinematicBridge(params: {
  get: () => RootState;
  builtRef: RefObject<BuiltCinematicTimeline | null>;
  viewportRef: RefObject<ViewportProfile>;
  stateRef: RefObject<ExperienceState>;
  veilRef: RefObject<HTMLDivElement | null>;
  skipRef: RefObject<() => void>;
  replayRef: RefObject<() => void>;
  isSoftwareGlRef: RefObject<boolean>;
  lastDrawMsRef: RefObject<number>;
  dispatch: Dispatch<ExperienceAction>;
}): () => void {
  const {
    get,
    builtRef,
    viewportRef,
    stateRef,
    veilRef,
    skipRef,
    replayRef,
    isSoftwareGlRef,
    lastDrawMsRef,
    dispatch,
  } = params;

  window.__BLOOM_CINEMATIC__ = {
    seekToScene: (scenePhase) => {
      const ctx = get();
      if (scenePhase === "interactive-ready") {
        if (builtRef.current) {
          builtRef.current.snapToHero();
        } else {
          const heroRig = createHeroRigState(viewportRef.current);
          applyRigToScene({
            scene: ctx.scene,
            camera: ctx.camera,
            gl: ctx.gl,
            veilEl: veilRef.current,
            rig: heroRig,
          });
          ctx.invalidate();
        }
        dispatch({ type: "SKIP_INTRO" });
        return;
      }

      const activeRunId = stateRef.current.timelineRunId;
      builtRef.current ??= buildTimelineForRun({
        viewport: viewportRef.current,
        get,
        veilRef,
        dispatch,
        activeRunId,
        isSoftwareGlRef,
        lastDrawMsRef,
        throttleSoftwareGl: false,
      });

      const t = getInspectTimeForScene(scenePhase);
      lastDrawMsRef.current = 0;
      builtRef.current.seekSilently(t);
      dispatch({ type: "ENTER_SCENE", scene: scenePhase, runId: activeRunId });
      ctx.invalidate();
    },
    seekToTime: (seconds) => {
      if (!builtRef.current) {
        return;
      }
      const clamped = Math.max(0, Math.min(CINEMATIC_TOTAL_DURATION, seconds));
      lastDrawMsRef.current = 0;
      builtRef.current.timeline.pause(clamped, false);
      get().invalidate();
    },
    skip: () => {
      skipRef.current();
    },
    replay: () => {
      replayRef.current();
    },
    getStatus: () => {
      const ctx = get();
      const cam = ctx.camera;
      const fov = cam instanceof THREE.PerspectiveCamera ? cam.fov : 32;
      return {
        phase: stateRef.current.phase,
        assetsReady: stateRef.current.assetsReady,
        invitationAccepted: stateRef.current.invitationAccepted,
        timelineRunId: stateRef.current.timelineRunId,
        time: builtRef.current
          ? Number(builtRef.current.timeline.time().toFixed(3))
          : CINEMATIC_TOTAL_DURATION,
        duration: CINEMATIC_TOTAL_DURATION,
        timelineActive: builtRef.current
          ? builtRef.current.timeline.isActive()
          : false,
        cameraPosition: [
          Number(cam.position.x.toFixed(3)),
          Number(cam.position.y.toFixed(3)),
          Number(cam.position.z.toFixed(3)),
        ],
        fov: Number(fov.toFixed(2)),
        exposure: Number(ctx.gl.toneMappingExposure.toFixed(3)),
      };
    },
  };

  return () => {
    delete window.__BLOOM_CINEMATIC__;
  };
}

function useCinematicViewportSync(params: {
  viewport: ViewportProfile;
  get: () => RootState;
  veilRef: RefObject<HTMLDivElement | null>;
  dispatch: Dispatch<ExperienceAction>;
  builtRef: RefObject<BuiltCinematicTimeline | null>;
  stateRef: RefObject<ExperienceState>;
  isSoftwareGlRef: RefObject<boolean>;
  lastDrawMsRef: RefObject<number>;
}): void {
  const {
    viewport,
    get,
    veilRef,
    dispatch,
    builtRef,
    stateRef,
    isSoftwareGlRef,
    lastDrawMsRef,
  } = params;

  useEffect(() => {
    if (
      stateRef.current.staticInspectPreset ||
      stateRef.current.phase === "interactive-ready"
    ) {
      return;
    }

    const activeBuilt = builtRef.current;
    if (activeBuilt && isCinematicPlaying(stateRef.current.phase)) {
      const savedTime = activeBuilt.timeline.time();
      const wasPaused = activeBuilt.timeline.paused();
      activeBuilt.destroy();

      const rebuilt = buildTimelineForRun({
        viewport,
        get,
        veilRef,
        dispatch,
        activeRunId: stateRef.current.timelineRunId,
        isSoftwareGlRef,
        lastDrawMsRef,
        throttleSoftwareGl: true,
      });

      builtRef.current = rebuilt;
      lastDrawMsRef.current = 0;
      rebuilt.seekSilently(savedTime);
      if (!wasPaused) {
        rebuilt.timeline.play();
      }
    }
  }, [
    viewport,
    get,
    veilRef,
    dispatch,
    builtRef,
    stateRef,
    isSoftwareGlRef,
    lastDrawMsRef,
  ]);
}

function useTimelineLifecycleEffect(params: {
  get: () => RootState;
  veilRef: RefObject<HTMLDivElement | null>;
  dispatch: Dispatch<ExperienceAction>;
  timelineRunId: number;
  staticInspectPreset: ExperienceState["staticInspectPreset"];
  isSettledHero: boolean;
  builtRef: RefObject<BuiltCinematicTimeline | null>;
  viewportRef: RefObject<ViewportProfile>;
  stateRef: RefObject<ExperienceState>;
  isSoftwareGlRef: RefObject<boolean>;
  lastDrawMsRef: RefObject<number>;
}): void {
  const {
    get,
    veilRef,
    dispatch,
    timelineRunId,
    staticInspectPreset,
    isSettledHero,
    builtRef,
    viewportRef,
    stateRef,
    isSoftwareGlRef,
    lastDrawMsRef,
  } = params;

  useEffect(() => {
    const { scene, camera, gl, invalidate } = get();
    const isPlaying = isCinematicPlaying(stateRef.current.phase);

    if (builtRef.current) {
      builtRef.current.destroy();
      builtRef.current = null;
    }

    if (staticInspectPreset) {
      applyLightingAndVeil({
        scene,
        gl,
        veilEl: veilRef.current,
        rig: createHeroRigState(viewportRef.current),
      });
      invalidate();
      return;
    }

    if (isSettledHero) {
      applyRigToScene({
        scene,
        camera,
        gl,
        veilEl: veilRef.current,
        rig: createHeroRigState(viewportRef.current),
      });
      invalidate();
      return;
    }

    if (!isPlaying) {
      return;
    }

    lastDrawMsRef.current = 0;
    const built = buildTimelineForRun({
      viewport: viewportRef.current,
      get,
      veilRef,
      dispatch,
      activeRunId: timelineRunId,
      isSoftwareGlRef,
      lastDrawMsRef,
      throttleSoftwareGl: true,
    });

    builtRef.current = built;
    built.timeline.play(0);

    return () => {
      built.destroy();
      if (builtRef.current === built) {
        builtRef.current = null;
      }
    };
  }, [
    get,
    veilRef,
    dispatch,
    timelineRunId,
    staticInspectPreset,
    isSettledHero,
    builtRef,
    viewportRef,
    stateRef,
    isSoftwareGlRef,
    lastDrawMsRef,
  ]);
}

export function ExperienceTimeline(): null {
  const {
    state,
    dispatch,
    viewport,
    quality,
    reducedMotion,
    veilRef,
    skipIntro,
    replay,
  } = useExperience();
  const get = useThree((s) => s.get);

  const builtRef = useRef<BuiltCinematicTimeline | null>(null);
  const viewportRef = useRef(viewport);
  const stateRef = useRef(state);
  const skipRef = useRef(skipIntro);
  const replayRef = useRef(replay);
  const isSoftwareGlRef = useRef(quality.isSoftwareGl);
  const lastDrawMsRef = useRef(0);

  useEffect(() => {
    isSoftwareGlRef.current = quality.isSoftwareGl;
    viewportRef.current = viewport;
    stateRef.current = state;
    skipRef.current = skipIntro;
    replayRef.current = replay;
  }, [quality.isSoftwareGl, viewport, state, skipIntro, replay]);

  useEffect(() => {
    if (
      state.phase !== "ready" ||
      !state.invitationAccepted ||
      state.staticInspectPreset
    ) {
      return;
    }
    dispatch({
      type: reducedMotion ? "ENTER_REDUCED_MOTION_HERO" : "BEGIN_CINEMATIC",
    });
  }, [
    state.phase,
    state.invitationAccepted,
    state.staticInspectPreset,
    reducedMotion,
    dispatch,
  ]);

  useEffect(() => {
    if (reducedMotion && isCinematicPlaying(state.phase)) {
      dispatch({ type: "ENTER_REDUCED_MOTION_HERO" });
    }
  }, [reducedMotion, state.phase, dispatch]);

  useTimelineLifecycleEffect({
    get,
    veilRef,
    dispatch,
    timelineRunId: state.timelineRunId,
    staticInspectPreset: state.staticInspectPreset,
    isSettledHero: state.phase === "interactive-ready",
    builtRef,
    viewportRef,
    stateRef,
    isSoftwareGlRef,
    lastDrawMsRef,
  });

  useCinematicViewportSync({
    viewport,
    get,
    veilRef,
    dispatch,
    builtRef,
    stateRef,
    isSoftwareGlRef,
    lastDrawMsRef,
  });

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    return registerCinematicBridge({
      get,
      builtRef,
      viewportRef,
      stateRef,
      veilRef,
      skipRef,
      replayRef,
      isSoftwareGlRef,
      lastDrawMsRef,
      dispatch,
    });
  }, [get, veilRef, dispatch]);

  return null;
}
