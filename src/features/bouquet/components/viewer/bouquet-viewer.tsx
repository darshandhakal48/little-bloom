"use client";

import { useProgress } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { Suspense, useCallback, useEffect, useRef, type JSX } from "react";

import { Bouquet } from "../../scene/bouquet/bouquet";
import type { PlainBounds } from "../../scene/bouquet/bouquet-bounds";
import { CinematicCamera } from "../../scene/camera/cinematic-camera";
import { InteractiveCameraControls } from "../../scene/camera/interactive-camera-controls";
import { GroundShadow } from "../../scene/studio/ground-shadow";
import { StudioBackground } from "../../scene/studio/studio-background";
import { StudioLighting } from "../../scene/studio/studio-lighting";
import { isCinematicPlaying } from "../../timeline/experience-state-machine";
import { useExperience } from "../experience/experience-provider";
import { ExperienceTimeline } from "../experience/experience-timeline";

declare global {
  interface Window {
    __BLOOM_METRICS__?: {
      drawCalls: number;
      triangles: number;
      geometries: number;
      textures: number;
      bounds: PlainBounds | null;
      preset: string;
      phase: string;
      qualityTier: string;
      isSoftwareGl: boolean;
      viewport: {
        width: number;
        height: number;
        tier: string;
        orientation: string;
      };
    };
  }
}

function LoadingProgressBridge(): null {
  const { progress, errors } = useProgress();
  const { dispatch } = useExperience();

  useEffect(() => {
    if (progress > 0) {
      dispatch({ type: "LOAD_PROGRESS", progress });
    }
  }, [progress, dispatch]);

  useEffect(() => {
    if (errors.length > 0) {
      dispatch({
        type: "LOAD_ERROR",
        message: "One or more botanical models could not be loaded.",
      });
    }
  }, [errors, dispatch]);

  return null;
}

export function BouquetViewer(): JSX.Element {
  const { state, dispatch, viewport, quality } = useExperience();
  const { gl, invalidate } = useThree();
  const readySentRef = useRef(false);
  const boundsRef = useRef<PlainBounds | null>(null);

  const publishMetrics = useCallback(
    (bounds: PlainBounds | null) => {
      if (typeof window === "undefined") {
        return;
      }
      const info = gl.info;
      window.__BLOOM_METRICS__ = {
        drawCalls: info.render.calls,
        triangles: info.render.triangles,
        geometries: info.memory.geometries,
        textures: info.memory.textures,
        bounds,
        preset: state.activePreset,
        phase: state.phase,
        qualityTier: quality.tier,
        isSoftwareGl: quality.isSoftwareGl,
        viewport: {
          width: viewport.width,
          height: viewport.height,
          tier: viewport.tier,
          orientation: viewport.orientation,
        },
      };
    },
    [
      gl,
      state.activePreset,
      state.phase,
      quality.tier,
      quality.isSoftwareGl,
      viewport,
    ],
  );

  const handleBoundsReady = useCallback(
    (bounds: PlainBounds) => {
      boundsRef.current = bounds;
      invalidate();

      requestAnimationFrame(() => {
        invalidate();
        requestAnimationFrame(() => {
          publishMetrics(bounds);
          if (!readySentRef.current) {
            readySentRef.current = true;
            dispatch({ type: "LOAD_COMPLETE" });
          }
        });
      });
    },
    [dispatch, invalidate, publishMetrics],
  );

  useEffect(() => {
    if (!boundsRef.current) {
      return;
    }
    invalidate();
    const id = requestAnimationFrame(() => {
      publishMetrics(boundsRef.current);
    });
    return () => { cancelAnimationFrame(id); };
  }, [state.activePreset, state.phase, viewport, invalidate, publishMetrics]);

  const staticCameraEnabled =
    !isCinematicPlaying(state.phase) &&
    (state.staticInspectPreset !== null ||
      state.phase === "initializing" ||
      state.phase === "invitation" ||
      state.phase === "loading");

  return (
    <>
      <LoadingProgressBridge />
      <StudioBackground envIntensity={quality.envIntensity} />
      <StudioLighting quality={quality} />
      <GroundShadow receiveRealtimeShadow={quality.shadows} />
      <CinematicCamera
        activePreset={state.activePreset}
        viewport={viewport}
        enabled={staticCameraEnabled}
      />
      <ExperienceTimeline />
      <InteractiveCameraControls />
      <Suspense fallback={null}>
        <Bouquet onBoundsReady={handleBoundsReady} />
      </Suspense>
    </>
  );
}

