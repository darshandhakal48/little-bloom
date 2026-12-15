"use client";

import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import * as THREE from "three";

import type {
  CameraPresetConfig,
  CameraPresetId,
  ViewportProfile,
} from "../../types/experience";

import { resolveCameraPreset } from "./camera-presets";

interface CinematicCameraProps {
  activePreset: CameraPresetId;
  viewport: ViewportProfile;
  enabled: boolean;
}

export function applyCameraPreset(
  cam: THREE.Camera,
  preset: CameraPresetConfig,
): void {
  cam.position.set(preset.position[0], preset.position[1], preset.position[2]);
  cam.lookAt(preset.target[0], preset.target[1], preset.target[2]);

  if (cam instanceof THREE.PerspectiveCamera) {
    cam.fov = preset.fov;
    cam.near = 0.08;
    cam.far = 60;
    cam.updateProjectionMatrix();
  }
}

export function CinematicCamera({
  activePreset,
  viewport,
  enabled,
}: CinematicCameraProps): null {
  const get = useThree((s) => s.get);

  useEffect(() => {
    if (!enabled) {
      return;
    }
    const { camera, invalidate } = get();
    const preset = resolveCameraPreset(activePreset, viewport);
    applyCameraPreset(camera, preset);
    invalidate();
  }, [get, activePreset, viewport, enabled]);

  return null;
}

