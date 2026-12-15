import * as THREE from "three";

export interface NormalizedAssetOptions {
  targetSize: number;
  fitAxis?: "width" | "height" | "max";
  preRotation?: [number, number, number];
  pivot?: "bottomCenter" | "center" | "materialBottomCenter";
  pivotMaterialMatch?: string;
}

export interface NormalizedAssetResult {
  group: THREE.Group;
  size: THREE.Vector3;
  scaleFactor: number;
}

function collectMaterialBounds(
  root: THREE.Object3D,
  materialMatch: string,
): THREE.Box3 {
  const referenceBox = new THREE.Box3();
  const lowerMatch = materialMatch.toLowerCase();

  root.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) {
      return;
    }
    const mats: unknown[] = Array.isArray(child.material)
      ? child.material
      : [child.material];
    const matched = mats.some(
      (m) =>
        m instanceof THREE.Material &&
        m.name.toLowerCase().includes(lowerMatch),
    );
    if (matched) {
      referenceBox.expandByObject(child);
    }
  });

  return referenceBox;
}

function resolveFitBasis(
  rawSize: THREE.Vector3,
  fitAxis: "width" | "height" | "max",
): number {
  if (fitAxis === "width") {
    return Math.max(rawSize.x, rawSize.z);
  }
  if (fitAxis === "height") {
    return rawSize.y;
  }
  return Math.max(rawSize.x, rawSize.y, rawSize.z);
}

export function normalizeModelAsset(
  source: THREE.Object3D,
  options: NormalizedAssetOptions,
): NormalizedAssetResult {
  const {
    targetSize,
    fitAxis = "max",
    preRotation = [0, 0, 0],
    pivot = "bottomCenter",
    pivotMaterialMatch,
  } = options;

  const wrapper = new THREE.Group();
  const inner = new THREE.Group();
  const rotGroup = new THREE.Group();

  rotGroup.rotation.set(preRotation[0], preRotation[1], preRotation[2]);
  rotGroup.add(source);
  inner.add(rotGroup);
  wrapper.add(inner);

  wrapper.updateMatrixWorld(true);

  const fullBox = new THREE.Box3().setFromObject(rotGroup);
  const referenceBox =
    pivot === "materialBottomCenter" && pivotMaterialMatch
      ? collectMaterialBounds(rotGroup, pivotMaterialMatch)
      : new THREE.Box3();

  const measureBox = referenceBox.isEmpty() ? fullBox : referenceBox;
  const rawSize = new THREE.Vector3();
  measureBox.getSize(rawSize);

  const basis = resolveFitBasis(rawSize, fitAxis);
  const safeBasis = basis > 1e-6 ? basis : 1;
  const scaleFactor = targetSize / safeBasis;

  const center = new THREE.Vector3();
  measureBox.getCenter(center);

  const pivotY = pivot === "center" ? center.y : measureBox.min.y;

  inner.scale.setScalar(scaleFactor);
  inner.position.set(
    -center.x * scaleFactor,
    -pivotY * scaleFactor,
    -center.z * scaleFactor,
  );

  wrapper.updateMatrixWorld(true);
  const finalBox = new THREE.Box3().setFromObject(wrapper);
  const finalSize = new THREE.Vector3();
  finalBox.getSize(finalSize);

  return {
    group: wrapper,
    size: finalSize,
    scaleFactor,
  };
}

export interface PlainBounds {
  min: [number, number, number];
  max: [number, number, number];
  size: [number, number, number];
  center: [number, number, number];
}

export function measureObjectBounds(object: THREE.Object3D): PlainBounds {
  object.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(object);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  return {
    min: [
      Number(box.min.x.toFixed(3)),
      Number(box.min.y.toFixed(3)),
      Number(box.min.z.toFixed(3)),
    ],
    max: [
      Number(box.max.x.toFixed(3)),
      Number(box.max.y.toFixed(3)),
      Number(box.max.z.toFixed(3)),
    ],
    size: [
      Number(size.x.toFixed(3)),
      Number(size.y.toFixed(3)),
      Number(size.z.toFixed(3)),
    ],
    center: [
      Number(center.x.toFixed(3)),
      Number(center.y.toFixed(3)),
      Number(center.z.toFixed(3)),
    ],
  };
}

