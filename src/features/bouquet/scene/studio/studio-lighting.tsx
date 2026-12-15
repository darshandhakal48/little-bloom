"use client";

import type { JSX } from "react";

import { PHASE2_APPROVED_LIGHTING } from "../../config/cinematic";
import type { QualityProfile } from "../../types/experience";

export const STUDIO_LIGHT_NAMES = {
  hemi: "studio-light-hemi",
  key: "studio-light-key",
  fill: "studio-light-fill",
  rim: "studio-light-rim",
} as const;

interface StudioLightingProps {
  quality: QualityProfile;
}

export function StudioLighting({ quality }: StudioLightingProps): JSX.Element {
  const shadowSize = quality.shadowMapSize;

  return (
    <group name="editorial-studio-lighting">
      <hemisphereLight
        name={STUDIO_LIGHT_NAMES.hemi}
        args={["#FDF9F2", "#CFC0AE", PHASE2_APPROVED_LIGHTING.hemiIntensity]}
        position={[0, 6, 0]}
      />

      <directionalLight
        name={STUDIO_LIGHT_NAMES.key}
        position={[-3.2, 4.8, 3.1]}
        intensity={PHASE2_APPROVED_LIGHTING.keyIntensity}
        color="#FFF5E8"
        castShadow={quality.shadows}
        shadow-mapSize-width={shadowSize}
        shadow-mapSize-height={shadowSize}
        shadow-camera-near={0.5}
        shadow-camera-far={12}
        shadow-camera-left={-1.8}
        shadow-camera-right={1.8}
        shadow-camera-top={2.6}
        shadow-camera-bottom={-0.6}
        shadow-bias={-0.0004}
        shadow-normalBias={0.025}
        shadow-radius={3.5}
      />

      <directionalLight
        name={STUDIO_LIGHT_NAMES.fill}
        position={[3.6, 2.0, 2.0]}
        intensity={PHASE2_APPROVED_LIGHTING.fillIntensity}
        color="#F6ECE6"
      />

      <directionalLight
        name={STUDIO_LIGHT_NAMES.rim}
        position={[0.9, 4.2, -3.4]}
        intensity={PHASE2_APPROVED_LIGHTING.rimIntensity}
        color="#FFFBF2"
      />
    </group>
  );
}

