"use client";

import { useGLTF } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type JSX } from "react";
import * as THREE from "three";

import { BOUQUET_METRICS } from "../../config/cameras";
import { BOTANICAL_ASSETS } from "../../types/assets";

import { measureObjectBounds, normalizeModelAsset } from "./bouquet-bounds";
import {
  BOTANICAL_RAMPS,
  createBotanicalMaterial,
  createBotanicalStemMaterial,
  type BotanicalColorRamp,
} from "./bouquet-materials";
import { WrappingAndRibbon } from "./wrapping-and-ribbon";

const MODEL_PATHS = {
  blushHeroRose: "/models/flowers/blush-garden-rose-hero.glb",
  stemmedRose: "/models/flowers/garden-rose-stemmed.glb",
  ivoryRanunculus: "/models/flowers/ivory-ranunculus-peony.glb",
  pinkTulipHead: "/models/flowers/soft-pink-tulip-head.glb",
  tulipStemmed: "/models/flowers/tulip-stemmed.glb",
  eucalyptusA: "/models/flowers/eucalyptus-sprig-a.glb",
  eucalyptusB: "/models/flowers/eucalyptus-sprig-b.glb",
} as const;

if (typeof window !== "undefined") {
  Object.values(MODEL_PATHS).forEach((path) => {
    useGLTF.preload(path);
  });
}

interface PlacementSpec {
  position: [number, number, number];
  rotation: [number, number, number];
  scale: number;
}

interface RoseSpec extends PlacementSpec {
  ramp: BotanicalColorRamp;
}

const STEMMED_ROSE_SPECS: readonly RoseSpec[] = [
  {
    position: [0.18, 1.44, 0.06],
    rotation: [0.28, -0.52, -0.22],
    scale: 0.36,
    ramp: BOTANICAL_RAMPS.blushStemmedRose,
  },
  {
    position: [-0.24, 1.25, 0.13],
    rotation: [0.46, 0.62, 0.22],
    scale: 0.34,
    ramp: BOTANICAL_RAMPS.dustyPinkRose,
  },
  {
    position: [0.22, 1.22, 0.15],
    rotation: [0.48, -0.62, -0.2],
    scale: 0.34,
    ramp: BOTANICAL_RAMPS.warmIvoryRose,
  },
  {
    position: [-0.14, 1.5, -0.08],
    rotation: [0.16, 0.35, 0.12],
    scale: 0.33,
    ramp: BOTANICAL_RAMPS.blushStemmedRose,
  },
];

const RANUNCULUS_SPECS: readonly PlacementSpec[] = [
  { position: [-0.24, 1.44, 0.04], rotation: [0.36, 0.48, 0.22], scale: 0.34 },
  { position: [0.14, 1.32, 0.25], rotation: [0.58, -0.32, -0.16], scale: 0.31 },
  { position: [0.04, 1.59, -0.05], rotation: [0.22, 1.18, -0.08], scale: 0.31 },
  { position: [-0.08, 1.15, 0.29], rotation: [0.76, 0.12, 0.08], scale: 0.27 },
];

const PHOTOGRAMMETRY_TULIP_SPECS: readonly PlacementSpec[] = [
  { position: [-0.34, 1.5, 0.01], rotation: [0.24, 0.62, 0.36], scale: 0.23 },
  { position: [0.35, 1.44, 0.02], rotation: [0.28, -0.72, -0.34], scale: 0.22 },
];

const EUCALYPTUS_SPECS: ReadonlyArray<PlacementSpec & { variant: "a" | "b" }> =
  [
    {
      variant: "a",
      position: [-0.22, 1.0, -0.18],
      rotation: [-0.14, 0.6, 0.3],
      scale: 0.82,
    },
    {
      variant: "b",
      position: [0.24, 1.02, -0.18],
      rotation: [-0.12, -0.48, -0.28],
      scale: 0.8,
    },
    {
      variant: "a",
      position: [0.06, 1.1, -0.22],
      rotation: [-0.18, 2.75, -0.1],
      scale: 0.72,
    },
    {
      variant: "b",
      position: [-0.22, 1.04, -0.04],
      rotation: [0.1, 1.45, 0.36],
      scale: 0.64,
    },
    {
      variant: "a",
      position: [0.22, 1.04, -0.02],
      rotation: [0.12, -1.35, -0.34],
      scale: 0.64,
    },
    {
      variant: "b",
      position: [0.14, 1.05, 0.08],
      rotation: [0.16, -0.65, -0.26],
      scale: 0.46,
    },
  ];

function isThreeMesh(obj: THREE.Object3D): obj is THREE.Mesh {
  return obj instanceof THREE.Mesh;
}

function applyBotanicalMaterialsToClone(
  root: THREE.Object3D,
  resolver: (mat: THREE.Material, meshName: string) => THREE.Material | null,
  createdMaterials: THREE.Material[],
): void {
  root.traverse((child) => {
    if (!isThreeMesh(child)) {
      return;
    }
    child.castShadow = true;
    child.receiveShadow = true;

    if (Array.isArray(child.material)) {
      const nextMats: THREE.Material[] = [];
      for (const item of child.material) {
        const next = resolver(item, child.name);
        if (next) {
          createdMaterials.push(next);
          nextMats.push(next);
        } else {
          nextMats.push(item);
        }
      }
      child.material = nextMats;
    } else {
      const next = resolver(child.material, child.name);
      if (next) {
        createdMaterials.push(next);
        child.material = next;
      }
    }
  });
}

function buildConnectingStem(
  topPoint: [number, number, number],
  radiusTop = 0.01,
  radiusBottom = 0.013,
): THREE.BufferGeometry {
  const [tx, ty, tz] = topPoint;
  const waistTarget = new THREE.Vector3(
    tx * 0.14,
    BOUQUET_METRICS.ribbonY - 0.14,
    tz * 0.14,
  );
  const midPoint = new THREE.Vector3(
    tx * 0.54,
    (ty + waistTarget.y) * 0.5 + 0.04,
    tz * 0.54,
  );
  const curve = new THREE.CatmullRomCurve3([
    waistTarget,
    midPoint,
    new THREE.Vector3(tx, ty + 0.05, tz),
  ]);

  const segments = 16;
  const radialSegs = 8;
  const tube = new THREE.TubeGeometry(
    curve,
    segments,
    radiusTop,
    radialSegs,
    false,
  );

  const pos = tube.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const ringIdx = Math.floor(i / (radialSegs + 1));
    const t = Math.min(1, ringIdx / segments);
    const ptOnCurve = curve.getPointAt(t);
    const scale = (radiusBottom + (radiusTop - radiusBottom) * t) / radiusTop;
    pos.setXYZ(
      i,
      ptOnCurve.x + (pos.getX(i) - ptOnCurve.x) * scale,
      ptOnCurve.y + (pos.getY(i) - ptOnCurve.y) * scale,
      ptOnCurve.z + (pos.getZ(i) - ptOnCurve.z) * scale,
    );
  }
  tube.computeVertexNormals();
  return tube;
}

interface AssemblyContext {
  floralGroup: THREE.Group;
  stemMat: THREE.MeshPhysicalMaterial;
  createdMaterials: THREE.Material[];
  createdGeometries: THREE.BufferGeometry[];
}

function addHeroRose(ctx: AssemblyContext, source: THREE.Object3D): void {
  const clone = source.clone(true);
  applyBotanicalMaterialsToClone(
    clone,
    (mat) =>
      createBotanicalMaterial(mat, {
        ramp: BOTANICAL_RAMPS.blushHeroRose,
        roughness: 0.72,
        sheen: 0.42,
        sheenColor: "#FFF5F6",
      }),
    ctx.createdMaterials,
  );

  const normalized = normalizeModelAsset(clone, {
    targetSize: 0.39,
    fitAxis: "width",
    pivot: "bottomCenter",
  });

  const pos: [number, number, number] = [-0.04, 1.24, 0.25];
  normalized.group.position.set(pos[0], pos[1], pos[2]);
  normalized.group.rotation.set(0.56, 0.16, 0.05);
  normalized.group.name = "hero-blush-garden-rose";
  ctx.floralGroup.add(normalized.group);

  const stemGeo = buildConnectingStem(
    [pos[0], pos[1] - 0.01, pos[2] - 0.04],
    0.011,
    0.014,
  );
  ctx.createdGeometries.push(stemGeo);
  const stemMesh = new THREE.Mesh(stemGeo, ctx.stemMat);
  stemMesh.castShadow = true;
  ctx.floralGroup.add(stemMesh);
}

function addStemmedRoses(ctx: AssemblyContext, source: THREE.Object3D): void {
  STEMMED_ROSE_SPECS.forEach((spec, idx) => {
    const clone = source.clone(true);
    applyBotanicalMaterialsToClone(
      clone,
      (mat) => {
        const lname = (mat.name || "").toLowerCase();
        if (lname.includes("petal")) {
          return createBotanicalMaterial(mat, {
            ramp: spec.ramp,
            roughness: 0.7,
            sheen: 0.44,
            sheenColor: "#FFF6F4",
          });
        }
        return createBotanicalMaterial(mat, {
          roughness: 0.78,
          sheen: 0.22,
          sheenColor: "#C9D3C0",
          tint: "#BCC7B4",
        });
      },
      ctx.createdMaterials,
    );

    const normalized = normalizeModelAsset(clone, {
      targetSize: spec.scale,
      fitAxis: "width",
      pivot: "materialBottomCenter",
      pivotMaterialMatch: "petal",
    });

    normalized.group.position.set(...spec.position);
    normalized.group.rotation.set(...spec.rotation);
    normalized.group.name = `garden-rose-${idx + 1}`;
    ctx.floralGroup.add(normalized.group);
  });
}

function addRanunculusBlooms(
  ctx: AssemblyContext,
  source: THREE.Object3D,
): void {
  RANUNCULUS_SPECS.forEach((spec, idx) => {
    const clone = source.clone(true);
    applyBotanicalMaterialsToClone(
      clone,
      (mat) =>
        createBotanicalMaterial(mat, {
          ramp: BOTANICAL_RAMPS.ivoryRanunculus,
          roughness: 0.74,
          sheen: 0.34,
          sheenColor: "#FFFDF8",
        }),
      ctx.createdMaterials,
    );

    const normalized = normalizeModelAsset(clone, {
      targetSize: spec.scale,
      fitAxis: "width",
      preRotation: [-Math.PI * 0.5, 0, 0],
      pivot: "center",
    });

    normalized.group.position.set(...spec.position);
    normalized.group.rotation.set(...spec.rotation);
    normalized.group.name = `ivory-ranunculus-${idx + 1}`;
    ctx.floralGroup.add(normalized.group);

    const stemGeo = buildConnectingStem(
      [spec.position[0], spec.position[1] - 0.05, spec.position[2] - 0.02],
      0.01,
      0.013,
    );
    ctx.createdGeometries.push(stemGeo);
    const stemMesh = new THREE.Mesh(stemGeo, ctx.stemMat);
    stemMesh.castShadow = true;
    ctx.floralGroup.add(stemMesh);
  });
}

function addTulips(
  ctx: AssemblyContext,
  tulipHeadSource: THREE.Object3D,
  stemmedTulipSource: THREE.Object3D,
): void {
  PHOTOGRAMMETRY_TULIP_SPECS.forEach((spec, idx) => {
    const clone = tulipHeadSource.clone(true);
    applyBotanicalMaterialsToClone(
      clone,
      (mat) =>
        createBotanicalMaterial(mat, {
          ramp: BOTANICAL_RAMPS.softPinkTulip,
          roughness: 0.64,
          sheen: 0.42,
          sheenColor: "#FFF3F5",
        }),
      ctx.createdMaterials,
    );

    const normalized = normalizeModelAsset(clone, {
      targetSize: spec.scale,
      fitAxis: "width",
      pivot: "bottomCenter",
    });

    normalized.group.position.set(...spec.position);
    normalized.group.rotation.set(...spec.rotation);
    normalized.group.name = `soft-pink-tulip-${idx + 1}`;
    ctx.floralGroup.add(normalized.group);

    const stemGeo = buildConnectingStem(
      [spec.position[0], spec.position[1] - 0.02, spec.position[2]],
      0.01,
      0.012,
    );
    ctx.createdGeometries.push(stemGeo);
    const stemMesh = new THREE.Mesh(stemGeo, ctx.stemMat);
    stemMesh.castShadow = true;
    ctx.floralGroup.add(stemMesh);
  });

  const stemmedClone = stemmedTulipSource.clone(true);
  applyBotanicalMaterialsToClone(
    stemmedClone,
    (mat) =>
      createBotanicalMaterial(mat, {
        ramp: BOTANICAL_RAMPS.softPinkTulip,
        roughness: 0.68,
        sheen: 0.35,
        sheenColor: "#FFF4F6",
      }),
    ctx.createdMaterials,
  );

  const normalized = normalizeModelAsset(stemmedClone, {
    targetSize: 0.88,
    fitAxis: "height",
    pivot: "bottomCenter",
  });
  normalized.group.position.set(-0.08, 0.88, -0.1);
  normalized.group.rotation.set(-0.1, 0.32, 0.14);
  normalized.group.name = "soft-pink-tulip-stemmed";
  ctx.floralGroup.add(normalized.group);
}

function addEucalyptus(
  ctx: AssemblyContext,
  sourceA: THREE.Object3D,
  sourceB: THREE.Object3D,
): void {
  EUCALYPTUS_SPECS.forEach((spec, idx) => {
    const source = spec.variant === "a" ? sourceA : sourceB;
    const clone = source.clone(true);

    applyBotanicalMaterialsToClone(
      clone,
      (mat) =>
        createBotanicalMaterial(mat, {
          ramp: BOTANICAL_RAMPS.eucalyptusSage,
          roughness: 0.84,
          sheen: 0.25,
          sheenColor: "#D9DFD2",
        }),
      ctx.createdMaterials,
    );

    const normalized = normalizeModelAsset(clone, {
      targetSize: spec.scale,
      fitAxis: "height",
      pivot: "bottomCenter",
    });

    normalized.group.position.set(...spec.position);
    normalized.group.rotation.set(...spec.rotation);
    normalized.group.name = `eucalyptus-sprig-${idx + 1}`;
    ctx.floralGroup.add(normalized.group);
  });
}

export interface BouquetProps {
  onBoundsReady?: (bounds: ReturnType<typeof measureObjectBounds>) => void;
}

export function Bouquet({ onBoundsReady }: BouquetProps): JSX.Element {
  const groupRef = useRef<THREE.Group>(null);
  const { invalidate } = useThree();

  const heroRoseGltf = useGLTF(MODEL_PATHS.blushHeroRose);
  const stemmedRoseGltf = useGLTF(MODEL_PATHS.stemmedRose);
  const peonyGltf = useGLTF(MODEL_PATHS.ivoryRanunculus);
  const pinkTulipGltf = useGLTF(MODEL_PATHS.pinkTulipHead);
  const stemmedTulipGltf = useGLTF(MODEL_PATHS.tulipStemmed);
  const eucalyptusAGltf = useGLTF(MODEL_PATHS.eucalyptusA);
  const eucalyptusBGltf = useGLTF(MODEL_PATHS.eucalyptusB);

  const composed = useMemo(() => {
    const createdMaterials: THREE.Material[] = [];
    const createdGeometries: THREE.BufferGeometry[] = [];
    const stemMat = createBotanicalStemMaterial();
    createdMaterials.push(stemMat);

    const floralGroup = new THREE.Group();
    floralGroup.name = "floral-arrangement";

    const ctx: AssemblyContext = {
      floralGroup,
      stemMat,
      createdMaterials,
      createdGeometries,
    };

    addHeroRose(ctx, heroRoseGltf.scene);
    addStemmedRoses(ctx, stemmedRoseGltf.scene);
    addRanunculusBlooms(ctx, peonyGltf.scene);
    addTulips(ctx, pinkTulipGltf.scene, stemmedTulipGltf.scene);
    addEucalyptus(ctx, eucalyptusAGltf.scene, eucalyptusBGltf.scene);

    return { floralGroup, createdMaterials, createdGeometries };
  }, [
    heroRoseGltf.scene,
    stemmedRoseGltf.scene,
    peonyGltf.scene,
    pinkTulipGltf.scene,
    stemmedTulipGltf.scene,
    eucalyptusAGltf.scene,
    eucalyptusBGltf.scene,
  ]);

  useEffect(() => {
    invalidate();
    if (groupRef.current && onBoundsReady) {
      onBoundsReady(measureObjectBounds(groupRef.current));
    }
  }, [composed, invalidate, onBoundsReady]);

  useEffect(() => {
    return () => {
      composed.createdGeometries.forEach((g) => { g.dispose(); });
      composed.createdMaterials.forEach((m) => { m.dispose(); });
    };
  }, [composed]);

  return (
    <group
      ref={groupRef}
      name="a-little-bloom-bouquet"
      userData={{ assetCount: BOTANICAL_ASSETS.length }}
    >
      <WrappingAndRibbon />
      <primitive object={composed.floralGroup} />
    </group>
  );
}

