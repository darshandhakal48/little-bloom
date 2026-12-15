"use client";

import { useEffect, useMemo, type JSX } from "react";
import * as THREE from "three";

import { createContactShadowTexture } from "../bouquet/bouquet-materials";

interface GroundShadowProps {
  receiveRealtimeShadow: boolean;
}

export function GroundShadow({
  receiveRealtimeShadow,
}: GroundShadowProps): JSX.Element {
  const shadowTex = useMemo(() => createContactShadowTexture(), []);

  const contactMaterial = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      }),
    [shadowTex],
  );

  const ambientFloorShadowMaterial = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.48,
        depthWrite: false,
      }),
    [shadowTex],
  );

  useEffect(() => {
    return () => {
      contactMaterial.dispose();
      ambientFloorShadowMaterial.dispose();
    };
  }, [contactMaterial, ambientFloorShadowMaterial]);

  return (
    <group name="studio-ground-shadow">
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0.02, 0.002, 0.01]}
        material={contactMaterial}
        renderOrder={-2}
      >
        <planeGeometry args={[1.02, 0.92]} />
      </mesh>

      <mesh
        rotation={[-Math.PI / 2, 0, -0.18]}
        position={[0.24, 0.001, -0.16]}
        material={ambientFloorShadowMaterial}
        renderOrder={-3}
      >
        <planeGeometry args={[2.15, 1.65]} />
      </mesh>

      {receiveRealtimeShadow && (
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.0, 0]}
          receiveShadow
        >
          <planeGeometry args={[8, 8]} />
          <shadowMaterial transparent opacity={0.14} color="#5D4D40" />
        </mesh>
      )}
    </group>
  );
}

