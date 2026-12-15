"use client";

import { OrbitControls } from "@react-three/drei";
import { useThree, type RootState } from "@react-three/fiber";
import { gsap } from "gsap";
import {
  useEffect,
  useMemo,
  useRef,
  type ComponentRef,
  type JSX,
  type RefObject,
} from "react";
import * as THREE from "three";

import { useExperience } from "../../components/experience/experience-provider";
import {
  calculateResetDuration,
  distanceBetween,
  isInteractionAllowed,
  resolveInteractionLimits,
  type InteractionCameraLimits,
} from "../../config/interaction";

type OrbitControlsHandle = ComponentRef<typeof OrbitControls>;

declare global {
  interface Window {
    __BLOOM_INTERACTION__?: {
      getStatus: () => {
        enabled: boolean;
        isResetting: boolean;
        cameraPosition: [number, number, number];
        target: [number, number, number];
        distance: number;
        polarAngle: number;
        azimuthAngle: number;
        fov: number;
        limits: InteractionCameraLimits;
      };
      setSphericalPose: (
        azimuthRad: number,
        polarRad: number,
        distance: number,
      ) => void;
      resetView: () => void;
    };
  }
}

interface ResetPoseArgs {
  camera: THREE.Camera;
  controls: OrbitControlsHandle;
  position: readonly [number, number, number];
  target: readonly [number, number, number];
  fov: number;
}

function applyResetFrame({
  camera,
  controls,
  position,
  target,
  fov,
}: ResetPoseArgs): void {
  camera.position.set(position[0], position[1], position[2]);
  controls.target.set(target[0], target[1], target[2]);

  if (camera instanceof THREE.PerspectiveCamera) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }

  controls.update();
}

function startResetTween(params: {
  get: () => RootState;
  controls: OrbitControlsHandle;
  controlsRef: RefObject<OrbitControlsHandle | null>;
  resetTweenRef: RefObject<gsap.core.Tween | null>;
  lim: InteractionCameraLimits;
  reducedMotion: boolean;
  isSoftwareGl: boolean;
}): void {
  const {
    get,
    controls,
    controlsRef,
    resetTweenRef,
    lim,
    reducedMotion,
    isSoftwareGl,
  } = params;
  const { camera, invalidate } = get();

  if (resetTweenRef.current) {
    resetTweenRef.current.kill();
    resetTweenRef.current = null;
  }

  const startPos: [number, number, number] = [
    camera.position.x,
    camera.position.y,
    camera.position.z,
  ];
  const startFov =
    camera instanceof THREE.PerspectiveCamera ? camera.fov : lim.heroFov;
  const duration = calculateResetDuration(
    startPos,
    lim.heroPosition,
    reducedMotion,
  );

  if (duration === 0) {
    applyResetFrame({
      camera,
      controls,
      position: lim.heroPosition,
      target: lim.heroTarget,
      fov: lim.heroFov,
    });
    invalidate();
    return;
  }

  const proxy = {
    px: startPos[0],
    py: startPos[1],
    pz: startPos[2],
    tx: controls.target.x,
    ty: controls.target.y,
    tz: controls.target.z,
    fov: startFov,
  };
  let lastRenderAt = 0;

  gsap.ticker.lagSmoothing(0);
  resetTweenRef.current = gsap.to(proxy, {
    px: lim.heroPosition[0],
    py: lim.heroPosition[1],
    pz: lim.heroPosition[2],
    tx: lim.heroTarget[0],
    ty: lim.heroTarget[1],
    tz: lim.heroTarget[2],
    fov: lim.heroFov,
    duration,
    ease: "power2.inOut",
    onUpdate: () => {
      const ctx = get();
      const ctrl = controlsRef.current;
      if (!ctrl) {
        return;
      }
      applyResetFrame({
        camera: ctx.camera,
        controls: ctrl,
        position: [proxy.px, proxy.py, proxy.pz],
        target: [proxy.tx, proxy.ty, proxy.tz],
        fov: proxy.fov,
      });
      const now = performance.now();
      if (!isSoftwareGl || now - lastRenderAt >= 90) {
        lastRenderAt = now;
        ctx.invalidate();
      }
    },
    onComplete: () => {
      resetTweenRef.current = null;
      const ctx = get();
      const ctrl = controlsRef.current;
      if (!ctrl) {
        return;
      }
      applyResetFrame({
        camera: ctx.camera,
        controls: ctrl,
        position: lim.heroPosition,
        target: lim.heroTarget,
        fov: lim.heroFov,
      });
      ctx.invalidate();
    },
  });
}

function registerBloomInteractionBridge(params: {
  get: () => RootState;
  controlsRef: RefObject<OrbitControlsHandle | null>;
  resetTweenRef: RefObject<gsap.core.Tween | null>;
  interactedOnceRef: RefObject<boolean>;
  limitsRef: RefObject<InteractionCameraLimits>;
  enabledRef: RefObject<boolean>;
  markInteractedRef: RefObject<() => void>;
  resetViewRef: RefObject<() => void>;
}): () => void {
  const {
    get,
    controlsRef,
    resetTweenRef,
    interactedOnceRef,
    limitsRef,
    enabledRef,
    markInteractedRef,
    resetViewRef,
  } = params;

  window.__BLOOM_INTERACTION__ = {
    getStatus: () => {
      const { camera } = get();
      const ctrl = controlsRef.current;
      const tgt: [number, number, number] = ctrl
        ? [
            Number(ctrl.target.x.toFixed(3)),
            Number(ctrl.target.y.toFixed(3)),
            Number(ctrl.target.z.toFixed(3)),
          ]
        : limitsRef.current.heroTarget;
      const pos: [number, number, number] = [
        Number(camera.position.x.toFixed(3)),
        Number(camera.position.y.toFixed(3)),
        Number(camera.position.z.toFixed(3)),
      ];
      const fov = camera instanceof THREE.PerspectiveCamera ? camera.fov : 32;

      return {
        enabled: Boolean(ctrl?.enabled && enabledRef.current),
        isResetting: Boolean(resetTweenRef.current?.isActive()),
        cameraPosition: pos,
        target: tgt,
        distance: Number(distanceBetween(pos, tgt).toFixed(3)),
        polarAngle: Number((ctrl?.getPolarAngle() ?? 0).toFixed(3)),
        azimuthAngle: Number((ctrl?.getAzimuthalAngle() ?? 0).toFixed(3)),
        fov: Number(fov.toFixed(2)),
        limits: limitsRef.current,
      };
    },
    setSphericalPose: (azimuthRad, polarRad, distance) => {
      const ctrl = controlsRef.current;
      if (!ctrl || !enabledRef.current) {
        return;
      }
      const { camera, invalidate } = get();

      if (resetTweenRef.current) {
        resetTweenRef.current.kill();
        resetTweenRef.current = null;
      }

      const spherical = new THREE.Spherical(distance, polarRad, azimuthRad);
      const offset = new THREE.Vector3().setFromSpherical(spherical);
      camera.position.copy(ctrl.target).add(offset);
      const prevDamping = ctrl.enableDamping;
      ctrl.enableDamping = false;
      ctrl.update();
      ctrl.enableDamping = prevDamping;

      if (!interactedOnceRef.current) {
        interactedOnceRef.current = true;
        markInteractedRef.current();
      }
      invalidate();
    },
    resetView: () => {
      resetViewRef.current();
    },
  };

  return () => {
    delete window.__BLOOM_INTERACTION__;
  };
}

function useControlsResetEffect(params: {
  resetRequestCount: number;
  lastHandledResetRef: RefObject<number>;
  enabledRef: RefObject<boolean>;
  controlsRef: RefObject<OrbitControlsHandle | null>;
  resetTweenRef: RefObject<gsap.core.Tween | null>;
  limitsRef: RefObject<InteractionCameraLimits>;
  reducedMotionRef: RefObject<boolean>;
  isSoftwareGl: boolean;
  get: () => RootState;
}): void {
  const {
    resetRequestCount,
    lastHandledResetRef,
    enabledRef,
    controlsRef,
    resetTweenRef,
    limitsRef,
    reducedMotionRef,
    isSoftwareGl,
    get,
  } = params;

  useEffect(() => {
    if (resetRequestCount === lastHandledResetRef.current) {
      return;
    }
    lastHandledResetRef.current = resetRequestCount;

    if (!enabledRef.current || !controlsRef.current) {
      return;
    }

    startResetTween({
      get,
      controls: controlsRef.current,
      controlsRef,
      resetTweenRef,
      lim: limitsRef.current,
      reducedMotion: reducedMotionRef.current,
      isSoftwareGl,
    });
  }, [
    resetRequestCount,
    lastHandledResetRef,
    enabledRef,
    controlsRef,
    resetTweenRef,
    limitsRef,
    reducedMotionRef,
    isSoftwareGl,
    get,
  ]);

  useEffect(() => {
    return () => {
      if (resetTweenRef.current) {
        resetTweenRef.current.kill();
        resetTweenRef.current = null;
      }
    };
  }, [resetTweenRef]);
}

function useControlsActivationEffect(params: {
  enabled: boolean;
  timelineRunId: number;
  limits: InteractionCameraLimits;
  controlsRef: RefObject<OrbitControlsHandle | null>;
  resetTweenRef: RefObject<gsap.core.Tween | null>;
  interactedOnceRef: RefObject<boolean>;
  limitsRef: RefObject<InteractionCameraLimits>;
  get: () => RootState;
}): void {
  const {
    enabled,
    timelineRunId,
    limits,
    controlsRef,
    resetTweenRef,
    interactedOnceRef,
    limitsRef,
    get,
  } = params;

  useEffect(() => {
    if (!enabled) {
      interactedOnceRef.current = false;
      if (resetTweenRef.current) {
        resetTweenRef.current.kill();
        resetTweenRef.current = null;
      }
    }
  }, [enabled, timelineRunId, interactedOnceRef, resetTweenRef]);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) {
      return;
    }
    const { invalidate } = get();

    if (enabled) {
      const lim = limitsRef.current;
      const prevDamping = controls.enableDamping;
      controls.enableDamping = false;
      controls.target.set(
        lim.heroTarget[0],
        lim.heroTarget[1],
        lim.heroTarget[2],
      );
      controls.enabled = true;
      controls.update();
      controls.enableDamping = prevDamping;
      invalidate();
      return;
    }

    if (resetTweenRef.current) {
      resetTweenRef.current.kill();
      resetTweenRef.current = null;
    }
    controls.enabled = false;
  }, [enabled, get, controlsRef, limitsRef, resetTweenRef]);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls || !enabled) {
      return;
    }
    const { camera, invalidate } = get();

    if (!interactedOnceRef.current) {
      applyResetFrame({
        camera,
        controls,
        position: limits.heroPosition,
        target: limits.heroTarget,
        fov: limits.heroFov,
      });
      invalidate();
      return;
    }

    controls.update();
    invalidate();
  }, [limits, enabled, get, controlsRef, interactedOnceRef]);
}

export function InteractiveCameraControls(): JSX.Element {
  const {
    state,
    viewport,
    quality,
    reducedMotion,
    resetRequestCount,
    markInteracted,
    resetView,
  } = useExperience();
  const get = useThree((s) => s.get);

  const controlsRef = useRef<OrbitControlsHandle | null>(null);
  const resetTweenRef = useRef<gsap.core.Tween | null>(null);
  const interactedOnceRef = useRef(false);
  const lastHandledResetRef = useRef(resetRequestCount);

  const enabled = isInteractionAllowed(state.phase, state.staticInspectPreset);
  const limits = useMemo(() => resolveInteractionLimits(viewport), [viewport]);
  const limitsRef = useRef(limits);
  const enabledRef = useRef(enabled);
  const reducedMotionRef = useRef(reducedMotion);
  const markInteractedRef = useRef(markInteracted);
  const resetViewRef = useRef(resetView);

  useEffect(() => {
    limitsRef.current = limits;
    enabledRef.current = enabled;
    reducedMotionRef.current = reducedMotion;
    markInteractedRef.current = markInteracted;
    resetViewRef.current = resetView;
  }, [limits, enabled, reducedMotion, markInteracted, resetView]);

  useControlsActivationEffect({
    enabled,
    timelineRunId: state.timelineRunId,
    limits,
    controlsRef,
    resetTweenRef,
    interactedOnceRef,
    limitsRef,
    get,
  });

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) {
      return;
    }

    const handleStart = (): void => {
      if (!enabledRef.current) {
        return;
      }
      if (resetTweenRef.current) {
        resetTweenRef.current.kill();
        resetTweenRef.current = null;
      }
      if (!interactedOnceRef.current) {
        interactedOnceRef.current = true;
        markInteractedRef.current();
      }
    };

    controls.addEventListener("start", handleStart);
    return () => {
      controls.removeEventListener("start", handleStart);
    };
  }, []);

  useControlsResetEffect({
    resetRequestCount,
    lastHandledResetRef,
    enabledRef,
    controlsRef,
    resetTweenRef,
    limitsRef,
    reducedMotionRef,
    isSoftwareGl: quality.isSoftwareGl,
    get,
  });

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    return registerBloomInteractionBridge({
      get,
      controlsRef,
      resetTweenRef,
      interactedOnceRef,
      limitsRef,
      enabledRef,
      markInteractedRef,
      resetViewRef,
    });
  }, [get]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault={false}
      enabled={enabled}
      enablePan={false}
      enableRotate={enabled}
      enableZoom={enabled}
      enableDamping={!reducedMotion && !quality.isSoftwareGl}
      dampingFactor={limits.dampingFactor}
      rotateSpeed={limits.rotateSpeed}
      zoomSpeed={limits.zoomSpeed}
      minDistance={limits.minDistance}
      maxDistance={limits.maxDistance}
      minPolarAngle={limits.minPolarAngle}
      maxPolarAngle={limits.maxPolarAngle}
      minAzimuthAngle={limits.minAzimuthAngle}
      maxAzimuthAngle={limits.maxAzimuthAngle}
      touches={{
        ONE: THREE.TOUCH.ROTATE,
        TWO: THREE.TOUCH.DOLLY_PAN,
      }}
    />
  );
}

