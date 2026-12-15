import * as THREE from "three";

import { BOTANICAL_PALETTE } from "../../config/palette";

export interface BotanicalColorRamp {
  key: string;
  deep: string;
  mid: string;
  light: string;
  preserveFoliage?: boolean;
  foliageMute?: number;
  lumMin?: number;
  lumMax?: number;
  foliageOnly?: boolean;
  strength?: number;
}

export const BOTANICAL_RAMPS: Record<string, BotanicalColorRamp> = {
  blushHeroRose: {
    key: "blush-hero-rose-v2",
    deep: "#C37F8E",
    mid: "#EBBEC8",
    light: "#FBEFF1",
    preserveFoliage: true,
    foliageMute: 0.35,
    lumMin: 0.14,
    lumMax: 0.88,
    strength: 0.88,
  },
  blushStemmedRose: {
    key: "blush-stemmed-rose-v2",
    deep: "#B67282",
    mid: "#E8BAC4",
    light: "#F9EEF0",
    preserveFoliage: false,
    lumMin: 0.06,
    lumMax: 0.56,
    strength: 1.0,
  },
  dustyPinkRose: {
    key: "dusty-pink-rose-v2",
    deep: "#985869",
    mid: "#D595A3",
    light: "#F1D2D9",
    preserveFoliage: false,
    lumMin: 0.06,
    lumMax: 0.56,
    strength: 1.0,
  },
  warmIvoryRose: {
    key: "warm-ivory-rose-v2",
    deep: "#C2AD95",
    mid: "#EBE0D0",
    light: "#FBF7F0",
    preserveFoliage: false,
    lumMin: 0.06,
    lumMax: 0.56,
    strength: 1.0,
  },
  ivoryRanunculus: {
    key: "ivory-ranunculus-v2",
    deep: "#C2B39F",
    mid: "#EBE2D5",
    light: "#FBF8F3",
    preserveFoliage: true,
    foliageMute: 0.42,
    lumMin: 0.14,
    lumMax: 0.84,
    strength: 0.96,
  },
  softPinkTulip: {
    key: "soft-pink-tulip",
    deep: "#D491A1",
    mid: "#F3C5CE",
    light: "#FBF0EB",
    preserveFoliage: true,
    foliageMute: 0.35,
    lumMin: 0.08,
    lumMax: 0.62,
    strength: 0.96,
  },
  eucalyptusSage: {
    key: "eucalyptus-sage",
    deep: "#5C6955",
    mid: "#9AA58F",
    light: "#C5CCB9",
    foliageOnly: true,
    lumMin: 0.08,
    lumMax: 0.72,
    strength: 0.85,
  },
};

const regradedTextureCache = new Map<string, THREE.CanvasTexture>();

function hexToRgb(hex: string): [number, number, number] {
  const c = new THREE.Color(hex);
  return [
    Math.round(c.r * 255),
    Math.round(c.g * 255),
    Math.round(c.b * 255),
  ];
}

function rgbToHsv(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;

  let h = 0;
  if (d > 1e-5) {
    if (max === rn) {
      h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
    } else if (max === gn) {
      h = ((bn - rn) / d + 2) * 60;
    } else {
      h = ((rn - gn) / d + 4) * 60;
    }
  }
  const s = max > 1e-5 ? d / max : 0;
  return [h, s, max];
}

function sampleThreeStopRamp(
  t: number,
  deep: [number, number, number],
  mid: [number, number, number],
  light: [number, number, number],
): [number, number, number] {
  const clamped = Math.max(0, Math.min(1, t));
  if (clamped < 0.5) {
    const f = clamped * 2;
    return [
      deep[0] + (mid[0] - deep[0]) * f,
      deep[1] + (mid[1] - deep[1]) * f,
      deep[2] + (mid[2] - deep[2]) * f,
    ];
  }
  const f = (clamped - 0.5) * 2;
  return [
    mid[0] + (light[0] - mid[0]) * f,
    mid[1] + (light[1] - mid[1]) * f,
    mid[2] + (light[2] - mid[2]) * f,
  ];
}

function getSourceDimensions(
  img: unknown,
): { width: number; height: number } | null {
  if (!img || typeof img !== "object") {
    return null;
  }
  const candidate = img as {
    naturalWidth?: number;
    naturalHeight?: number;
    width?: number;
    height?: number;
  };
  const width = candidate.naturalWidth ?? candidate.width ?? 0;
  const height = candidate.naturalHeight ?? candidate.height ?? 0;
  if (width <= 0 || height <= 0) {
    return null;
  }
  return { width, height };
}

function applyBotanicalPixelRegrade(
  data: Uint8ClampedArray,
  ramp: BotanicalColorRamp,
): void {
  const deepRgb = hexToRgb(ramp.deep);
  const midRgb = hexToRgb(ramp.mid);
  const lightRgb = hexToRgb(ramp.light);
  const sageTarget = hexToRgb(BOTANICAL_PALETTE.eucalyptusSage);

  const lumMin = ramp.lumMin ?? 0.08;
  const lumMax = ramp.lumMax ?? 0.85;
  const lumSpan = Math.max(0.05, lumMax - lumMin);
  const strength = ramp.strength ?? 1.0;
  const foliageMute = ramp.foliageMute ?? 0.3;

  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 8) {
      continue;
    }

    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const [h, s] = rgbToHsv(r, g, b);
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    const isGreen = h >= 55 && h <= 178 && s > 0.13 && g >= r * 0.92;

    if (ramp.foliageOnly) {
      const t = Math.pow(
        Math.max(0, Math.min(1, (lum - lumMin) / lumSpan)),
        0.92,
      );
      const [nr, ng, nb] = sampleThreeStopRamp(t, deepRgb, midRgb, lightRgb);
      data[i] = Math.round(r + (nr - r) * strength);
      data[i + 1] = Math.round(g + (ng - g) * strength);
      data[i + 2] = Math.round(b + (nb - b) * strength);
      continue;
    }

    if (ramp.preserveFoliage && isGreen) {
      const greenLum = Math.max(0.28, Math.min(1.05, lum * 1.15));
      data[i] = Math.round(r + (sageTarget[0] * greenLum - r) * foliageMute);
      data[i + 1] = Math.round(
        g + (sageTarget[1] * greenLum - g) * foliageMute,
      );
      data[i + 2] = Math.round(
        b + (sageTarget[2] * greenLum - b) * foliageMute,
      );
      continue;
    }

    const normLum = Math.max(0, Math.min(1, (lum - lumMin) / lumSpan));
    const curved = Math.pow(normLum, 0.88);
    const [nr, ng, nb] = sampleThreeStopRamp(curved, deepRgb, midRgb, lightRgb);
    data[i] = Math.round(r + (nr - r) * strength);
    data[i + 1] = Math.round(g + (ng - g) * strength);
    data[i + 2] = Math.round(b + (nb - b) * strength);
  }
}

function isCanvasDrawable(img: unknown): img is CanvasImageSource {
  if (typeof img !== "object" || img === null) {
    return false;
  }
  return (
    img instanceof HTMLImageElement ||
    img instanceof HTMLCanvasElement ||
    img instanceof ImageBitmap
  );
}

export function regradeBotanicalTexture(
  sourceTexture: THREE.Texture | null | undefined,
  ramp: BotanicalColorRamp,
): THREE.Texture | null {
  if (!sourceTexture || typeof document === "undefined") {
    return sourceTexture ?? null;
  }

  const cacheKey = `${sourceTexture.uuid}::${ramp.key}`;
  const cached = regradedTextureCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const img: unknown = sourceTexture.image;
  const dims = getSourceDimensions(img);
  if (!isCanvasDrawable(img) || !dims) {
    return sourceTexture;
  }

  const maxDim = 512;
  const scale = Math.min(1, maxDim / Math.max(dims.width, dims.height));
  const width = Math.max(1, Math.round(dims.width * scale));
  const height = Math.max(1, Math.round(dims.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) {
    return sourceTexture;
  }

  ctx.drawImage(img, 0, 0, width, height);
  const imageData = ctx.getImageData(0, 0, width, height);
  applyBotanicalPixelRegrade(imageData.data, ramp);
  ctx.putImageData(imageData, 0, 0);

  const output = new THREE.CanvasTexture(canvas);
  output.colorSpace = THREE.SRGBColorSpace;
  output.flipY = sourceTexture.flipY;
  output.wrapS = sourceTexture.wrapS;
  output.wrapT = sourceTexture.wrapT;
  output.repeat.copy(sourceTexture.repeat);
  output.offset.copy(sourceTexture.offset);
  output.anisotropy = 4;
  output.needsUpdate = true;

  regradedTextureCache.set(cacheKey, output);
  return output;
}

function extractStandardMaterialProps(sourceMat: THREE.Material): {
  sourceMap: THREE.Texture | null;
  normalMap: THREE.Texture | null;
  normalScale: THREE.Vector2;
  roughnessMap: THREE.Texture | null;
  aoMap: THREE.Texture | null;
  aoMapIntensity: number;
  alphaMap: THREE.Texture | null;
  alphaTest: number;
  transparent: boolean;
} {
  if (sourceMat instanceof THREE.MeshStandardMaterial) {
    return {
      sourceMap: sourceMat.map,
      normalMap: sourceMat.normalMap,
      normalScale: sourceMat.normalScale.clone().multiplyScalar(0.85),
      roughnessMap: sourceMat.roughnessMap,
      aoMap: sourceMat.aoMap,
      aoMapIntensity: sourceMat.aoMapIntensity,
      alphaMap: sourceMat.alphaMap,
      alphaTest: sourceMat.alphaTest,
      transparent: sourceMat.transparent,
    };
  }
  return {
    sourceMap: null,
    normalMap: null,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: null,
    aoMap: null,
    aoMapIntensity: 1,
    alphaMap: null,
    alphaTest: 0,
    transparent: false,
  };
}

export function createBotanicalMaterial(
  sourceMat: THREE.Material,
  options: {
    ramp?: BotanicalColorRamp;
    roughness?: number;
    sheen?: number;
    sheenColor?: string;
    sheenRoughness?: number;
    tint?: string;
    doubleSide?: boolean;
  },
): THREE.MeshPhysicalMaterial {
  const props = extractStandardMaterialProps(sourceMat);
  const regradedMap =
    options.ramp && props.sourceMap
      ? regradeBotanicalTexture(props.sourceMap, options.ramp)
      : props.sourceMap;

  return new THREE.MeshPhysicalMaterial({
    name: `${sourceMat.name || "botanical"}_${options.ramp?.key ?? "std"}`,
    color: new THREE.Color(options.tint ?? "#FFFFFF"),
    map: regradedMap,
    normalMap: props.normalMap,
    normalScale: props.normalScale,
    roughnessMap: props.roughnessMap,
    aoMap: props.aoMap,
    aoMapIntensity: props.aoMapIntensity,
    alphaMap: props.alphaMap,
    alphaTest: props.alphaTest,
    transparent: props.transparent,
    roughness: options.roughness ?? 0.72,
    metalness: 0.0,
    sheen: options.sheen ?? 0.36,
    sheenRoughness: options.sheenRoughness ?? 0.74,
    sheenColor: new THREE.Color(options.sheenColor ?? "#FBF3EE"),
    side: options.doubleSide !== false ? THREE.DoubleSide : THREE.FrontSide,
  });
}

export function createBotanicalStemMaterial(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(BOTANICAL_PALETTE.stemGreen),
    roughness: 0.78,
    metalness: 0.0,
    sheen: 0.18,
    sheenRoughness: 0.82,
    sheenColor: new THREE.Color("#97A68B"),
  });
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function paintCottonPaperBlobs(
  aCtx: CanvasRenderingContext2D,
  bCtx: CanvasRenderingContext2D,
  size: number,
  rand: () => number,
): void {
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 12 + rand() * 44;
    const bright = rand() > 0.5;

    const grad = aCtx.createRadialGradient(x, y, 0, x, y, rad);
    grad.addColorStop(
      0,
      bright ? "rgba(255, 252, 246, 0.08)" : "rgba(206, 192, 173, 0.08)",
    );
    grad.addColorStop(1, "rgba(245, 239, 229, 0)");
    aCtx.fillStyle = grad;
    aCtx.beginPath();
    aCtx.arc(x, y, rad, 0, Math.PI * 2);
    aCtx.fill();

    const bGrad = bCtx.createRadialGradient(x, y, 0, x, y, rad);
    bGrad.addColorStop(
      0,
      bright ? "rgba(154, 154, 154, 0.14)" : "rgba(104, 104, 104, 0.14)",
    );
    bGrad.addColorStop(1, "rgba(128, 128, 128, 0)");
    bCtx.fillStyle = bGrad;
    bCtx.beginPath();
    bCtx.arc(x, y, rad, 0, Math.PI * 2);
    bCtx.fill();
  }
}

function paintCottonPaperFibers(params: {
  aCtx: CanvasRenderingContext2D;
  bCtx: CanvasRenderingContext2D;
  rCtx: CanvasRenderingContext2D;
  size: number;
  rand: () => number;
}): void {
  const { aCtx, bCtx, rCtx, size, rand } = params;
  for (let i = 0; i < 2400; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 3 + rand() * 14;
    const ang = rand() * Math.PI * 2;
    const dx = Math.cos(ang) * len;
    const dy = Math.sin(ang) * len;

    aCtx.strokeStyle =
      rand() > 0.5 ? "rgba(255, 253, 249, 0.22)" : "rgba(195, 181, 162, 0.14)";
    aCtx.lineWidth = 0.6 + rand() * 0.7;
    aCtx.beginPath();
    aCtx.moveTo(x, y);
    aCtx.lineTo(x + dx, y + dy);
    aCtx.stroke();

    bCtx.strokeStyle =
      rand() > 0.5 ? "rgba(165, 165, 165, 0.24)" : "rgba(92, 92, 92, 0.22)";
    bCtx.lineWidth = 0.7;
    bCtx.beginPath();
    bCtx.moveTo(x, y);
    bCtx.lineTo(x + dx, y + dy);
    bCtx.stroke();

    rCtx.strokeStyle =
      rand() > 0.5 ? "rgba(235, 235, 235, 0.2)" : "rgba(195, 195, 195, 0.2)";
    rCtx.lineWidth = 0.8;
    rCtx.beginPath();
    rCtx.moveTo(x, y);
    rCtx.lineTo(x + dx, y + dy);
    rCtx.stroke();
  }
}

function createCanvasTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  isColor: boolean,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

let cachedPaperTextures: {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} | null = null;

function getCottonPaperTextures(): {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} | null {
  if (cachedPaperTextures) {
    return cachedPaperTextures;
  }
  if (typeof document === "undefined") {
    return null;
  }

  const size = 512;
  const rand = mulberry32(41927);

  const albedoCanvas = document.createElement("canvas");
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext("2d");

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext("2d");

  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext("2d");

  if (!aCtx || !bCtx || !rCtx) {
    return null;
  }

  aCtx.fillStyle = "#F5EFE5";
  aCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = "#DCDCDC";
  rCtx.fillRect(0, 0, size, size);

  paintCottonPaperBlobs(aCtx, bCtx, size, rand);
  paintCottonPaperFibers({ aCtx, bCtx, rCtx, size, rand });

  cachedPaperTextures = {
    albedo: createCanvasTexture(albedoCanvas, 2.2, 2.2, true),
    bump: createCanvasTexture(bumpCanvas, 2.2, 2.2, false),
    roughness: createCanvasTexture(roughCanvas, 2.2, 2.2, false),
  };
  return cachedPaperTextures;
}

export interface WrappingMaterialSet {
  outerIvory: THREE.MeshPhysicalMaterial;
  outerIvoryWarm: THREE.MeshPhysicalMaterial;
  innerTissue: THREE.MeshPhysicalMaterial;
  innerCoreShadow: THREE.MeshStandardMaterial;
}

interface PaperTextures {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
}

function buildPaperPhysicalMaterial(params: {
  name: string;
  color: string;
  bumpScale: number;
  roughness: number;
  sheen: number;
  sheenRoughness: number;
  sheenColor: string;
  tex: PaperTextures | null;
  includeRoughnessMap: boolean;
}): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    name: params.name,
    color: new THREE.Color(params.color),
    map: params.tex ? params.tex.albedo : null,
    bumpMap: params.tex ? params.tex.bump : null,
    bumpScale: params.bumpScale,
    roughnessMap:
      params.includeRoughnessMap && params.tex ? params.tex.roughness : null,
    roughness: params.roughness,
    metalness: 0.0,
    sheen: params.sheen,
    sheenRoughness: params.sheenRoughness,
    sheenColor: new THREE.Color(params.sheenColor),
    vertexColors: true,
    side: THREE.DoubleSide,
  });
}

export function createWrappingPaperMaterials(): WrappingMaterialSet {
  const tex = getCottonPaperTextures();

  const outerIvory = buildPaperPhysicalMaterial({
    name: "wrapping-ivory-outer",
    color: "#EEE4D5",
    bumpScale: 0.011,
    roughness: 0.91,
    sheen: 0.16,
    sheenRoughness: 0.88,
    sheenColor: "#FAF4EA",
    tex,
    includeRoughnessMap: true,
  });

  const outerIvoryWarm = buildPaperPhysicalMaterial({
    name: "wrapping-ivory-secondary",
    color: "#E5D8C6",
    bumpScale: 0.012,
    roughness: 0.93,
    sheen: 0.14,
    sheenRoughness: 0.9,
    sheenColor: "#F5EBE0",
    tex,
    includeRoughnessMap: true,
  });

  const innerTissue = buildPaperPhysicalMaterial({
    name: "wrapping-inner-tissue",
    color: BOTANICAL_PALETTE.wrappingInnerTissue,
    bumpScale: 0.011,
    roughness: 0.86,
    sheen: 0.28,
    sheenRoughness: 0.8,
    sheenColor: "#FFFFFF",
    tex,
    includeRoughnessMap: false,
  });

  const innerCoreShadow = new THREE.MeshStandardMaterial({
    name: "wrapping-core-interior",
    color: new THREE.Color("#C9B9A4"),
    roughness: 0.96,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  return { outerIvory, outerIvoryWarm, innerTissue, innerCoreShadow };
}

let cachedSatinTextures: {
  bump: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} | null = null;

function getSatinWeaveTextures(): {
  bump: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} | null {
  if (cachedSatinTextures) {
    return cachedSatinTextures;
  }
  if (typeof document === "undefined") {
    return null;
  }

  const size = 256;
  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext("2d");

  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext("2d");

  if (!bCtx || !rCtx) {
    return null;
  }

  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = "#5C5C5C";
  rCtx.fillRect(0, 0, size, size);

  for (let x = 0; x < size; x += 2) {
    const isSelvedge = x < 10 || x > size - 10;
    const tone = isSelvedge ? 156 : 124 + Math.sin(x * 0.7) * 14;
    bCtx.fillStyle = `rgb(${tone}, ${tone}, ${tone})`;
    bCtx.fillRect(x, 0, 1, size);

    const rTone = isSelvedge ? 132 : 84 + Math.sin(x * 0.7) * 12;
    rCtx.fillStyle = `rgb(${rTone}, ${rTone}, ${rTone})`;
    rCtx.fillRect(x, 0, 1, size);
  }

  for (let y = 0; y < size; y += 3) {
    bCtx.fillStyle = "rgba(255,255,255,0.06)";
    bCtx.fillRect(0, y, size, 1);
  }

  cachedSatinTextures = {
    bump: createCanvasTexture(bumpCanvas, 1, 5, false),
    roughness: createCanvasTexture(roughCanvas, 1, 5, false),
  };
  return cachedSatinTextures;
}

export function createSatinRibbonMaterial(): THREE.MeshPhysicalMaterial {
  const satinTex = getSatinWeaveTextures();
  return new THREE.MeshPhysicalMaterial({
    name: "champagne-blush-satin-ribbon",
    color: new THREE.Color("#CFA19B"),
    bumpMap: satinTex?.bump ?? null,
    bumpScale: 0.006,
    roughnessMap: satinTex?.roughness ?? null,
    roughness: 0.44,
    metalness: 0.03,
    sheen: 1.0,
    sheenRoughness: 0.34,
    sheenColor: new THREE.Color("#F8E2DC"),
    clearcoat: 0.0,
    vertexColors: true,
    side: THREE.DoubleSide,
  });
}

let cachedShadowTex: THREE.CanvasTexture | null = null;

export function createContactShadowTexture(): THREE.CanvasTexture | null {
  if (cachedShadowTex) {
    return cachedShadowTex;
  }
  if (typeof document === "undefined") {
    return null;
  }

  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return null;
  }

  const cx = size / 2;
  const cy = size / 2;
  const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, size / 2);
  grad.addColorStop(0.0, "rgba(72, 56, 44, 0.42)");
  grad.addColorStop(0.24, "rgba(78, 62, 49, 0.27)");
  grad.addColorStop(0.52, "rgba(90, 73, 59, 0.12)");
  grad.addColorStop(0.78, "rgba(104, 88, 72, 0.035)");
  grad.addColorStop(1.0, "rgba(104, 88, 72, 0.0)");

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  cachedShadowTex = new THREE.CanvasTexture(canvas);
  cachedShadowTex.needsUpdate = true;
  return cachedShadowTex;
}

