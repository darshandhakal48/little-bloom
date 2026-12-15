"use client";

import { useThree } from "@react-three/fiber";
import { useEffect, useMemo, type JSX } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

import { STUDIO_PALETTE } from "../../config/palette";

interface StudioBackgroundProps {
  envIntensity: number;
}

const STUDIO_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const STUDIO_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uPorcelain;
  uniform vec3 uIvory;
  uniform vec3 uWarmFloor;
  varying vec3 vWorldPos;

  void main() {
    vec3 dir = normalize(vWorldPos);
    float up = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
    float upperGlow = smoothstep(0.42, 0.84, up);
    float floorWarmth = smoothstep(0.52, 0.20, up);
    float softboxHalo = 1.0 - smoothstep(0.0, 0.92, length(dir.xy - vec2(-0.06, 0.12)));

    vec3 col = mix(uIvory, uPorcelain, upperGlow);
    col = mix(col, uWarmFloor, floorWarmth * 0.42);
    col = mix(col, vec3(0.985, 0.972, 0.952), softboxHalo * 0.35);

    gl_FragColor = vec4(col, 1.0);
  }
`;

function applyStudioEnvironment(
  targetScene: THREE.Scene,
  envTexture: THREE.Texture | null,
  envIntensity: number,
  bgHex?: string,
): void {
  targetScene.environment = envTexture;
  if (envTexture) {
    targetScene.environmentIntensity = envIntensity;
  }
  if (bgHex) {
    targetScene.background = new THREE.Color(bgHex);
  }
}

export function StudioBackground({
  envIntensity,
}: StudioBackgroundProps): JSX.Element {
  const get = useThree((s) => s.get);

  useEffect(() => {
    const { gl, scene, invalidate } = get();
    const pmrem = new THREE.PMREMGenerator(gl);
    pmrem.compileEquirectangularShader();
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.045);

    applyStudioEnvironment(
      scene,
      envTarget.texture,
      envIntensity,
      STUDIO_PALETTE.porcelain,
    );
    invalidate();

    return () => {
      applyStudioEnvironment(scene, null, 0);
      envTarget.dispose();
      roomEnv.dispose();
      pmrem.dispose();
    };
  }, [get, envIntensity]);

  const backdropMaterial = useMemo(() => {
    const porcelain = new THREE.Color().setRGB(
      246 / 255,
      241 / 255,
      233 / 255,
    );
    const ivory = new THREE.Color().setRGB(237 / 255, 228 / 255, 215 / 255);
    const warmFloor = new THREE.Color().setRGB(227 / 255, 214 / 255, 198 / 255);

    return new THREE.ShaderMaterial({
      uniforms: {
        uPorcelain: { value: porcelain },
        uIvory: { value: ivory },
        uWarmFloor: { value: warmFloor },
      },
      vertexShader: STUDIO_VERTEX_SHADER,
      fragmentShader: STUDIO_FRAGMENT_SHADER,
      side: THREE.BackSide,
      depthWrite: false,
      toneMapped: false,
    });
  }, []);

  useEffect(() => {
    return () => {
      backdropMaterial.dispose();
    };
  }, [backdropMaterial]);

  return (
    <mesh
      name="ivory-studio-cyclorama"
      material={backdropMaterial}
      scale={[24, 24, 24]}
      renderOrder={-10}
    >
      <sphereGeometry args={[1, 32, 24]} />
    </mesh>
  );
}

