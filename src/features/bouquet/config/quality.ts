import type { QualityProfile, QualityTier } from "../types/experience";

export interface QualityInput {
  isSoftwareGl: boolean;
  isMobile: boolean;
  deviceMemory?: number;
  hardwareConcurrency?: number;
  reducedMotion: boolean;
}

const SOFTWARE_GL_REGEX = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i;

export function isSoftwareRendererString(
  renderer: string | null | undefined,
): boolean {
  if (!renderer) {
    return false;
  }
  return SOFTWARE_GL_REGEX.test(renderer);
}

export function detectWebGLCapability(): {
  supported: boolean;
  isSoftwareGl: boolean;
  rendererString: string;
} {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return { supported: true, isSoftwareGl: false, rendererString: "" };
  }

  try {
    const canvas = document.createElement("canvas");
    const gl =
      (canvas.getContext("webgl2")) ??
      (canvas.getContext("webgl"));

    if (!gl) {
      return { supported: false, isSoftwareGl: false, rendererString: "" };
    }

    const debugInfo = gl.getExtension("WEBGL_debug_renderer_info");
    const param = debugInfo ? debugInfo.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const rendererString = String(gl.getParameter(param) ?? "");
    gl.getExtension("WEBGL_lose_context")?.loseContext();

    return {
      supported: true,
      isSoftwareGl: isSoftwareRendererString(rendererString),
      rendererString,
    };
  } catch {
    return { supported: false, isSoftwareGl: false, rendererString: "" };
  }
}

export function resolveQualityProfile(input: QualityInput): QualityProfile {
  const { isSoftwareGl, isMobile, deviceMemory, hardwareConcurrency } = input;

  if (isSoftwareGl) {
    return {
      tier: "low",
      dpr: [1, 1],
      shadows: false,
      shadowMapSize: 512,
      antialias: false,
      envIntensity: 0.72,
      isSoftwareGl: true,
    };
  }

  const lowMemory = typeof deviceMemory === "number" && deviceMemory <= 4;
  const lowCores =
    typeof hardwareConcurrency === "number" && hardwareConcurrency <= 4;

  let tier: QualityTier = "high";
  if (isMobile && (lowMemory || lowCores)) {
    tier = "low";
  } else if (isMobile || lowMemory) {
    tier = "medium";
  }

  if (tier === "low") {
    return {
      tier: "low",
      dpr: [1, 1.25],
      shadows: true,
      shadowMapSize: 1024,
      antialias: true,
      envIntensity: 0.72,
      isSoftwareGl: false,
    };
  }

  if (tier === "medium") {
    return {
      tier: "medium",
      dpr: [1, 1.5],
      shadows: true,
      shadowMapSize: 1024,
      antialias: true,
      envIntensity: 0.72,
      isSoftwareGl: false,
    };
  }

  return {
    tier: "high",
    dpr: [1, 2],
    shadows: true,
    shadowMapSize: 2048,
    antialias: true,
    envIntensity: 0.72,
    isSoftwareGl: false,
  };
}

