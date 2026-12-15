"use client";

import { useEffect, useMemo, type JSX } from "react";
import * as THREE from "three";

import { BOUQUET_METRICS } from "../../config/cameras";

import {
  createSatinRibbonMaterial,
  createWrappingPaperMaterials,
} from "./bouquet-materials";

interface PaperSheetParams {
  azimuth: number;
  halfArc: number;
  baseRadius: number;
  waistRadius: number;
  topHeight: number;
  topRadius: number;
  layerOffset: number;
  peakShift?: number;
  cornerDrop?: number;
  pleatStrength?: number;
  pleatFreq?: number;
  lipCurl?: number;
  seed?: number;
  bottomY?: number;
}

function appendGridIndices(
  indices: number[],
  uSegs: number,
  vSegs: number,
): void {
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * (uSegs + 1) + iu;
      const b = a + 1;
      const c = (iv + 1) * (uSegs + 1) + iu;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }
}

function buildIndexedGeometry(
  positions: number[],
  uvs: number[],
  colors: number[],
  indices: number[],
): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function computePaperSheetRadius(
  yRaw: number,
  v: number,
  shoulderProfile: number,
  params: Required<
    Pick<
      PaperSheetParams,
      "baseRadius" | "waistRadius" | "topHeight" | "topRadius" | "lipCurl" | "bottomY"
    >
  >,
): number {
  const waistY = BOUQUET_METRICS.ribbonY;
  if (yRaw <= waistY) {
    const t = Math.max(
      0,
      Math.min(1, (yRaw - params.bottomY) / Math.max(0.05, waistY - params.bottomY)),
    );
    const pinch = Math.pow(Math.sin(t * Math.PI * 0.5), 1.4);
    return params.baseRadius + (params.waistRadius - params.baseRadius) * pinch;
  }

  const t = Math.max(
    0,
    Math.min(1, (yRaw - waistY) / Math.max(0.1, params.topHeight - waistY)),
  );
  const flare = Math.pow(t, 1.15);
  let radius =
    params.waistRadius + (params.topRadius - params.waistRadius) * flare;

  if (v > 0.72) {
    const lipT = (v - 0.72) / 0.28;
    radius +=
      Math.pow(lipT, 1.85) * params.lipCurl * (0.6 + 0.4 * shoulderProfile);
  }
  return radius;
}

function buildFloristPaperSheet(params: PaperSheetParams): THREE.BufferGeometry {
  const {
    azimuth,
    halfArc,
    baseRadius,
    waistRadius,
    topHeight,
    topRadius,
    layerOffset,
    peakShift = 0.0,
    cornerDrop = 0.22,
    pleatStrength = 0.032,
    pleatFreq = 3,
    lipCurl = 0.065,
    seed = 0,
    bottomY = 0.0,
  } = params;

  const uSegs = 44;
  const vSegs = 38;
  const waistY = BOUQUET_METRICS.ribbonY;
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const shadeColor = new THREE.Color();

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const s = u * 2 - 1;
      const distFromPeak = Math.min(
        1,
        Math.abs(s - peakShift) / (1 + Math.abs(peakShift)),
      );
      const shoulderProfile = Math.cos(distFromPeak * Math.PI * 0.5);
      const localTopY =
        topHeight - cornerDrop * (1 - Math.pow(shoulderProfile, 1.45));
      const yRaw = bottomY + v * (localTopY - bottomY);

      const radius = computePaperSheetRadius(yRaw, v, shoulderProfile, {
        baseRadius,
        waistRadius,
        topHeight,
        topRadius,
        lipCurl,
        bottomY,
      });

      const waistProximity = Math.exp(-Math.pow((yRaw - waistY) / 0.21, 2));
      const angle = azimuth + s * halfArc * (1.0 - waistProximity * 0.16);
      const edgeFade = Math.sin(u * Math.PI);
      const foldWave =
        Math.sin((s * pleatFreq + (v - 0.35) * 0.52) * Math.PI + seed) * 0.65 +
        Math.cos((s * (pleatFreq + 1.5) - v * 0.38) * Math.PI + seed * 1.7) *
          0.35;
      const crispFold =
        Math.sign(foldWave) * Math.pow(Math.abs(foldWave), 0.82);
      const pleatAmp =
        pleatStrength *
        (0.32 + 0.68 * edgeFade) *
        (0.45 + 0.85 * Math.min(1, Math.abs(yRaw - waistY) * 1.15 + 0.35));
      const ridgeCrease =
        Math.exp(-Math.pow(Math.abs(s - peakShift * 0.7) * 5.2, 2)) *
        0.022 *
        Math.max(0, v - 0.2);

      const finalRadius =
        radius + layerOffset + crispFold * pleatAmp + ridgeCrease;
      let y = yRaw;
      if (bottomY <= 0.02 && v < 0.08) {
        y = Math.max(0.003, y + (1 - v / 0.08) * Math.max(0, crispFold * 0.008));
      }
      if (v > 0.86) {
        y -= Math.pow((v - 0.86) / 0.14, 2) * lipCurl * 0.2 * shoulderProfile;
      }

      positions.push(Math.sin(angle) * finalRadius, y, Math.cos(angle) * finalRadius);
      uvs.push(u, v);

      const ao = Math.max(
        0.68,
        1.0 -
          waistProximity * 0.16 -
          Math.max(0, -crispFold) * 0.095 -
          (y < 0.22 ? (1 - y / 0.22) * 0.1 : 0) -
          (1 - edgeFade) * 0.04,
      );
      shadeColor.setRGB(ao, ao * 0.982, ao * 0.955);
      colors.push(shadeColor.r, shadeColor.g, shadeColor.b);
    }
  }

  appendGridIndices(indices, uSegs, vSegs);
  return buildIndexedGeometry(positions, uvs, colors, indices);
}

interface RibbonStripParams {
  points: THREE.Vector3[];
  closed?: boolean;
  segments?: number;
  widthAt: (t: number) => number;
  twistAt?: (t: number) => number;
  cupDepth?: number;
  rippleAmp?: number;
  referenceNormal?: THREE.Vector3;
  notchedTip?: boolean;
  isLoop?: boolean;
}

function advanceRibbonFrame(
  index: number,
  tangent: THREE.Vector3,
  upRef: THREE.Vector3,
  prevNormal: THREE.Vector3,
): { binormal: THREE.Vector3; normal: THREE.Vector3 } {
  const binormal = new THREE.Vector3();
  const normal = new THREE.Vector3();

  if (index === 0) {
    binormal.crossVectors(tangent, upRef);
    if (binormal.lengthSq() < 1e-5) {
      binormal.crossVectors(tangent, new THREE.Vector3(1, 0, 0));
    }
    binormal.normalize();
    normal.crossVectors(binormal, tangent).normalize();
    return { binormal, normal };
  }

  normal.copy(prevNormal).addScaledVector(tangent, -prevNormal.dot(tangent));
  if (normal.lengthSq() < 1e-5) {
    normal.copy(upRef).addScaledVector(tangent, -upRef.dot(tangent));
  }
  normal.normalize();
  binormal.crossVectors(tangent, normal).normalize();
  return { binormal, normal };
}

function appendRibbonCrossSection(params: {
  t: number;
  crossSegs: number;
  pt: THREE.Vector3;
  tangent: THREE.Vector3;
  twistedBinormal: THREE.Vector3;
  twistedNormal: THREE.Vector3;
  halfWidth: number;
  pinchFactor: number;
  cupDepth: number;
  rippleAmp: number;
  notchedTip: boolean;
  isLoop: boolean;
  positions: number[];
  uvs: number[];
  colors: number[];
  shade: THREE.Color;
}): void {
  const {
    t,
    crossSegs,
    pt,
    tangent,
    twistedBinormal,
    twistedNormal,
    halfWidth,
    pinchFactor,
    cupDepth,
    rippleAmp,
    notchedTip,
    isLoop,
    positions,
    uvs,
    colors,
    shade,
  } = params;

  for (let j = 0; j <= crossSegs; j++) {
    const u = j / crossSegs;
    const s = u * 2 - 1;
    const cup = (1 - s * s) * cupDepth;
    const gatherPleat = Math.cos(s * Math.PI * 2.0) * rippleAmp * pinchFactor;
    const silkWave = !isLoop
      ? Math.sin(t * Math.PI * 3.0 + s * 1.1) * rippleAmp * 0.7
      : 0;
    const normalOffset = cup + gatherPleat + silkWave;
    const tipShift =
      notchedTip && t > 0.9 ? -((t - 0.9) / 0.1) * (s * 0.024) : 0;

    positions.push(
      pt.x +
        twistedBinormal.x * (s * halfWidth) +
        twistedNormal.x * normalOffset +
        tangent.x * tipShift,
      pt.y +
        twistedBinormal.y * (s * halfWidth) +
        twistedNormal.y * normalOffset +
        tangent.y * tipShift,
      pt.z +
        twistedBinormal.z * (s * halfWidth) +
        twistedNormal.z * normalOffset +
        tangent.z * tipShift,
    );
    uvs.push(u, t * 5.0);

    const knotAo = 1.0 - pinchFactor * 0.24;
    const innerLoopAo = isLoop && t > 0.56 ? 0.86 : 1.0;
    const pleatShade =
      1.0 - Math.max(0, -Math.cos(s * Math.PI * 2.0)) * 0.08 * pinchFactor;
    const lum = Math.max(
      0.68,
      Math.min(1.0, knotAo * innerLoopAo * pleatShade),
    );
    shade.setRGB(lum, lum * 0.975, lum * 0.97);
    colors.push(shade.r, shade.g, shade.b);
  }
}

function buildSculptedRibbonStrip(
  params: RibbonStripParams,
): THREE.BufferGeometry {
  const {
    points,
    closed = false,
    segments = 72,
    widthAt,
    twistAt = () => 0,
    cupDepth = 0.005,
    rippleAmp = 0.004,
    referenceNormal = new THREE.Vector3(0, 0, 1),
    notchedTip = false,
    isLoop = false,
  } = params;

  const curve = new THREE.CatmullRomCurve3(points, closed, "centripetal", 0.5);
  const crossSegs = 8;
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const upRef = referenceNormal.clone().normalize();
  const prevNormal = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const pt = new THREE.Vector3();
  const shade = new THREE.Color();

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    curve.getPointAt(t, pt);
    curve.getTangentAt(t, tangent).normalize();

    const { binormal, normal } = advanceRibbonFrame(
      i,
      tangent,
      upRef,
      prevNormal,
    );
    prevNormal.copy(normal);

    const twist = twistAt(t);
    const cosT = Math.cos(twist);
    const sinT = Math.sin(twist);
    const twistedBinormal = binormal
      .clone()
      .multiplyScalar(cosT)
      .addScaledVector(normal, sinT);
    const twistedNormal = normal
      .clone()
      .multiplyScalar(cosT)
      .addScaledVector(binormal, -sinT);

    const halfWidth = widthAt(t) * 0.5;
    const pinchFactor = isLoop
      ? Math.exp(-Math.pow(Math.min(t, 1 - t) * 5.2, 2))
      : Math.exp(-Math.pow(t * 5.0, 2));

    appendRibbonCrossSection({
      t,
      crossSegs,
      pt,
      tangent,
      twistedBinormal,
      twistedNormal,
      halfWidth,
      pinchFactor,
      cupDepth,
      rippleAmp,
      notchedTip,
      isLoop,
      positions,
      uvs,
      colors,
      shade,
    });
  }

  appendGridIndices(indices, crossSegs, segments);
  return buildIndexedGeometry(positions, uvs, colors, indices);
}

function buildWrappedKnotCollarGeometry(): THREE.BufferGeometry {
  const uSegs = 28;
  const vSegs = 20;
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const c = new THREE.Color();

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    const theta = (v - 0.5) * Math.PI * 1.45;
    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const s = u * 2 - 1;
      const widthPinch = 0.036 * (0.86 + 0.14 * Math.abs(Math.sin(theta)));
      const crease = Math.sin(s * Math.PI * 2.5) * 0.0022;

      positions.push(
        s * widthPinch,
        Math.sin(theta) * 0.044,
        Math.cos(theta) * 0.036 + crease + (1 - s * s) * 0.005,
      );
      uvs.push(u, v * 2.0);

      const lum = Math.max(
        0.72,
        (0.8 + 0.2 * Math.max(0, Math.cos(theta))) *
          (1.0 - Math.abs(crease) * 18.0),
      );
      c.setRGB(lum, lum * 0.975, lum * 0.97);
      colors.push(c.r, c.g, c.b);
    }
  }

  appendGridIndices(indices, uSegs, vSegs);
  return buildIndexedGeometry(positions, uvs, colors, indices);
}

function buildWaistBandGeometry(): THREE.BufferGeometry {
  const uSegs = 64;
  const vSegs = 14;
  const waistY = BOUQUET_METRICS.ribbonY;
  const bandHalfHeight = 0.044;
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const c = new THREE.Color();

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    const sv = v * 2 - 1;
    const y = waistY + sv * bandHalfHeight;
    const waistFlare = sv * sv * 0.01;
    const silkCrown = (1 - sv * sv) * 0.006;

    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const angle = u * Math.PI * 2;
      const gather = Math.sin(angle * 5 + sv * 1.4) * 0.0028;
      const r = 0.193 + waistFlare + silkCrown + gather;

      positions.push(Math.sin(angle) * r, y, Math.cos(angle) * r);
      uvs.push(u * 4, v);

      const creaseShade = 0.88 + (1 - Math.abs(sv)) * 0.12;
      c.setRGB(creaseShade, creaseShade * 0.98, creaseShade * 0.975);
      colors.push(c.r, c.g, c.b);
    }
  }

  appendGridIndices(indices, uSegs, vSegs);
  return buildIndexedGeometry(positions, uvs, colors, indices);
}

const OUTER_PAPER_SPECS: ReadonlyArray<PaperSheetParams & { warm: boolean }> = [
  {
    azimuth: Math.PI + 0.38,
    halfArc: 1.08,
    baseRadius: 0.275,
    waistRadius: 0.168,
    topHeight: 1.62,
    topRadius: 0.54,
    layerOffset: 0.0,
    peakShift: 0.16,
    cornerDrop: 0.34,
    pleatStrength: 0.03,
    pleatFreq: 3.0,
    lipCurl: 0.068,
    seed: 0.4,
    warm: true,
  },
  {
    azimuth: Math.PI - 0.4,
    halfArc: 1.08,
    baseRadius: 0.278,
    waistRadius: 0.172,
    topHeight: 1.58,
    topRadius: 0.53,
    layerOffset: 0.008,
    peakShift: -0.18,
    cornerDrop: 0.32,
    pleatStrength: 0.03,
    pleatFreq: 3.0,
    lipCurl: 0.064,
    seed: 1.9,
    warm: false,
  },
  {
    azimuth: -Math.PI * 0.52,
    halfArc: 1.02,
    baseRadius: 0.282,
    waistRadius: 0.176,
    topHeight: 1.4,
    topRadius: 0.5,
    layerOffset: 0.015,
    peakShift: -0.24,
    cornerDrop: 0.28,
    pleatStrength: 0.034,
    pleatFreq: 3.5,
    lipCurl: 0.066,
    seed: 3.1,
    warm: false,
  },
  {
    azimuth: Math.PI * 0.52,
    halfArc: 1.02,
    baseRadius: 0.282,
    waistRadius: 0.177,
    topHeight: 1.38,
    topRadius: 0.49,
    layerOffset: 0.019,
    peakShift: 0.22,
    cornerDrop: 0.27,
    pleatStrength: 0.034,
    pleatFreq: 3.5,
    lipCurl: 0.062,
    seed: 4.7,
    warm: true,
  },
  {
    azimuth: -0.46,
    halfArc: 0.94,
    baseRadius: 0.286,
    waistRadius: 0.181,
    topHeight: 1.18,
    topRadius: 0.48,
    layerOffset: 0.026,
    peakShift: -0.32,
    cornerDrop: 0.22,
    pleatStrength: 0.028,
    pleatFreq: 2.8,
    lipCurl: 0.058,
    seed: 6.2,
    warm: false,
  },
  {
    azimuth: 0.44,
    halfArc: 0.92,
    baseRadius: 0.288,
    waistRadius: 0.183,
    topHeight: 1.15,
    topRadius: 0.47,
    layerOffset: 0.032,
    peakShift: 0.3,
    cornerDrop: 0.21,
    pleatStrength: 0.027,
    pleatFreq: 2.8,
    lipCurl: 0.06,
    seed: 7.8,
    warm: false,
  },
];

const INNER_TISSUE_SPECS: readonly PaperSheetParams[] = [
  {
    azimuth: Math.PI,
    halfArc: 1.35,
    baseRadius: 0.155,
    waistRadius: 0.156,
    topHeight: 1.44,
    topRadius: 0.43,
    layerOffset: -0.026,
    peakShift: 0.05,
    cornerDrop: 0.18,
    pleatStrength: 0.016,
    pleatFreq: 3.5,
    lipCurl: 0.03,
    seed: 9.1,
    bottomY: 0.64,
  },
  {
    azimuth: -0.82,
    halfArc: 0.9,
    baseRadius: 0.155,
    waistRadius: 0.158,
    topHeight: 1.24,
    topRadius: 0.39,
    layerOffset: -0.024,
    peakShift: -0.1,
    cornerDrop: 0.14,
    pleatStrength: 0.015,
    pleatFreq: 3.5,
    lipCurl: 0.028,
    seed: 11.4,
    bottomY: 0.64,
  },
  {
    azimuth: 0.82,
    halfArc: 0.9,
    baseRadius: 0.155,
    waistRadius: 0.158,
    topHeight: 1.22,
    topRadius: 0.38,
    layerOffset: -0.024,
    peakShift: 0.12,
    cornerDrop: 0.14,
    pleatStrength: 0.015,
    pleatFreq: 3.5,
    lipCurl: 0.028,
    seed: 13.7,
    bottomY: 0.64,
  },
];

function buildInnerCoreGeometry(): THREE.BufferGeometry {
  const innerCoreGeo = new THREE.CylinderGeometry(
    0.32,
    0.23,
    1.04,
    32,
    12,
    false,
  );
  const corePos = innerCoreGeo.attributes.position;
  for (let i = 0; i < corePos.count; i++) {
    const x = corePos.getX(i);
    const y = corePos.getY(i) + 0.54;
    const z = corePos.getZ(i);
    const pinch = Math.exp(-Math.pow((y - BOUQUET_METRICS.ribbonY) / 0.25, 2));
    const scale = 1.0 - pinch * 0.44;
    corePos.setXYZ(i, x * scale, y, z * scale);
  }
  innerCoreGeo.computeVertexNormals();
  return innerCoreGeo;
}

function buildBowGeometries(): {
  leftLoopGeo: THREE.BufferGeometry;
  rightLoopGeo: THREE.BufferGeometry;
  leftTailGeo: THREE.BufferGeometry;
  rightTailGeo: THREE.BufferGeometry;
} {
  const bowY = BOUQUET_METRICS.ribbonY;
  const bowZ = 0.222;

  const leftLoopGeo = buildSculptedRibbonStrip({
    points: [
      new THREE.Vector3(-0.01, bowY + 0.014, bowZ + 0.008),
      new THREE.Vector3(-0.092, bowY + 0.068, bowZ + 0.084),
      new THREE.Vector3(-0.205, bowY + 0.056, bowZ + 0.104),
      new THREE.Vector3(-0.236, bowY - 0.016, bowZ + 0.074),
      new THREE.Vector3(-0.142, bowY - 0.054, bowZ + 0.046),
      new THREE.Vector3(-0.012, bowY - 0.014, bowZ + 0.012),
    ],
    closed: true,
    segments: 76,
    widthAt: (t) => 0.03 + Math.pow(Math.sin(t * Math.PI), 0.78) * 0.062,
    twistAt: (t) =>
      0.24 * Math.sin(t * Math.PI) + 0.12 * Math.sin(t * Math.PI * 2),
    cupDepth: 0.006,
    rippleAmp: 0.005,
    referenceNormal: new THREE.Vector3(-0.2, 0.45, 0.87),
    isLoop: true,
  });

  const rightLoopGeo = buildSculptedRibbonStrip({
    points: [
      new THREE.Vector3(0.01, bowY + 0.016, bowZ + 0.008),
      new THREE.Vector3(0.098, bowY + 0.076, bowZ + 0.088),
      new THREE.Vector3(0.212, bowY + 0.058, bowZ + 0.104),
      new THREE.Vector3(0.24, bowY - 0.018, bowZ + 0.074),
      new THREE.Vector3(0.14, bowY - 0.056, bowZ + 0.048),
      new THREE.Vector3(0.012, bowY - 0.014, bowZ + 0.012),
    ],
    closed: true,
    segments: 76,
    widthAt: (t) => 0.03 + Math.pow(Math.sin(t * Math.PI), 0.78) * 0.064,
    twistAt: (t) =>
      -0.24 * Math.sin(t * Math.PI) - 0.12 * Math.sin(t * Math.PI * 2),
    cupDepth: 0.006,
    rippleAmp: 0.005,
    referenceNormal: new THREE.Vector3(0.2, 0.45, 0.87),
    isLoop: true,
  });

  const leftTailGeo = buildSculptedRibbonStrip({
    points: [
      new THREE.Vector3(-0.012, bowY - 0.02, bowZ + 0.002),
      new THREE.Vector3(-0.052, bowY - 0.12, bowZ + 0.056),
      new THREE.Vector3(-0.095, bowY - 0.25, bowZ + 0.088),
      new THREE.Vector3(-0.125, bowY - 0.385, bowZ + 0.118),
      new THREE.Vector3(-0.148, bowY - 0.505, bowZ + 0.135),
    ],
    closed: false,
    segments: 60,
    widthAt: (t) => 0.034 + Math.pow(t, 0.55) * 0.034,
    twistAt: (t) => -0.14 + Math.sin(t * Math.PI * 1.5) * 0.22,
    cupDepth: 0.004,
    rippleAmp: 0.005,
    referenceNormal: new THREE.Vector3(-0.22, 0.12, 0.96),
    notchedTip: true,
  });

  const rightTailGeo = buildSculptedRibbonStrip({
    points: [
      new THREE.Vector3(0.014, bowY - 0.02, bowZ + 0.002),
      new THREE.Vector3(0.058, bowY - 0.135, bowZ + 0.062),
      new THREE.Vector3(0.102, bowY - 0.28, bowZ + 0.098),
      new THREE.Vector3(0.126, bowY - 0.43, bowZ + 0.125),
      new THREE.Vector3(0.144, bowY - 0.57, bowZ + 0.144),
    ],
    closed: false,
    segments: 64,
    widthAt: (t) => 0.034 + Math.pow(t, 0.52) * 0.036,
    twistAt: (t) => 0.14 - Math.sin(t * Math.PI * 1.4) * 0.2,
    cupDepth: 0.004,
    rippleAmp: 0.005,
    referenceNormal: new THREE.Vector3(0.24, 0.12, 0.96),
    notchedTip: true,
  });

  return { leftLoopGeo, rightLoopGeo, leftTailGeo, rightTailGeo };
}

function buildAllWrappingGeometries() {
  const innerCoreGeo = buildInnerCoreGeometry();
  const paperSheets = OUTER_PAPER_SPECS.map((spec) => ({
    id: `${spec.azimuth}-${spec.seed ?? 0}`,
    geo: buildFloristPaperSheet(spec),
    warm: spec.warm,
  }));
  const tissueSheets = INNER_TISSUE_SPECS.map((spec) => ({
    id: `${spec.azimuth}-${spec.seed ?? 0}`,
    geo: buildFloristPaperSheet(spec),
  }));
  const waistBandGeo = buildWaistBandGeometry();
  const knotCollarGeo = buildWrappedKnotCollarGeometry();
  const bow = buildBowGeometries();

  return {
    innerCoreGeo,
    paperSheets,
    tissueSheets,
    waistBandGeo,
    knotCollarGeo,
    ...bow,
  };
}

export function WrappingAndRibbon(): JSX.Element {
  const { paperMaterials, satinMaterial, geometries } = useMemo(
    () => ({
      paperMaterials: createWrappingPaperMaterials(),
      satinMaterial: createSatinRibbonMaterial(),
      geometries: buildAllWrappingGeometries(),
    }),
    [],
  );

  useEffect(() => {
    return () => {
      geometries.innerCoreGeo.dispose();
      geometries.paperSheets.forEach((s) => {
        s.geo.dispose();
      });
      geometries.tissueSheets.forEach((s) => {
        s.geo.dispose();
      });
      geometries.waistBandGeo.dispose();
      geometries.knotCollarGeo.dispose();
      geometries.leftLoopGeo.dispose();
      geometries.rightLoopGeo.dispose();
      geometries.leftTailGeo.dispose();
      geometries.rightTailGeo.dispose();
      paperMaterials.outerIvory.dispose();
      paperMaterials.outerIvoryWarm.dispose();
      paperMaterials.innerTissue.dispose();
      paperMaterials.innerCoreShadow.dispose();
      satinMaterial.dispose();
    };
  }, [geometries, paperMaterials, satinMaterial]);

  return (
    <group name="bouquet-wrapping-and-ribbon">
      <mesh
        geometry={geometries.innerCoreGeo}
        material={paperMaterials.innerCoreShadow}
        receiveShadow
      />

      <group name="ivory-wrapping-sheets">
        {geometries.paperSheets.map((sheet) => (
          <mesh
            key={`paper-sheet-${sheet.id}`}
            geometry={sheet.geo}
            material={
              sheet.warm
                ? paperMaterials.outerIvoryWarm
                : paperMaterials.outerIvory
            }
            castShadow
            receiveShadow
          />
        ))}
      </group>

      <group name="inner-tissue-collar">
        {geometries.tissueSheets.map((sheet) => (
          <mesh
            key={`tissue-${sheet.id}`}
            geometry={sheet.geo}
            material={paperMaterials.innerTissue}
            receiveShadow
          />
        ))}
      </group>

      <group name="champagne-blush-satin-ribbon" rotation={[0, 0.12, 0]}>
        <mesh
          geometry={geometries.waistBandGeo}
          material={satinMaterial}
          castShadow
          receiveShadow
        />
        <mesh
          geometry={geometries.knotCollarGeo}
          material={satinMaterial}
          position={[0, BOUQUET_METRICS.ribbonY, 0.212]}
          castShadow
          receiveShadow
        />
        <mesh
          geometry={geometries.leftLoopGeo}
          material={satinMaterial}
          castShadow
          receiveShadow
        />
        <mesh
          geometry={geometries.rightLoopGeo}
          material={satinMaterial}
          castShadow
          receiveShadow
        />
        <mesh
          geometry={geometries.leftTailGeo}
          material={satinMaterial}
          castShadow
          receiveShadow
        />
        <mesh
          geometry={geometries.rightTailGeo}
          material={satinMaterial}
          castShadow
          receiveShadow
        />
      </group>
    </group>
  );
}

