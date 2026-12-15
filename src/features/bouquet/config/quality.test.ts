import { describe, expect, it } from "vitest";

import { isSoftwareRendererString, resolveQualityProfile } from "./quality";

describe("adaptive quality and software WebGL detection", () => {
  it("detects common software WebGL renderer strings", () => {
    expect(isSoftwareRendererString("Google SwiftShader")).toBe(true);
    expect(
      isSoftwareRendererString(
        "ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device))",
      ),
    ).toBe(true);
    expect(isSoftwareRendererString("llvmpipe (LLVM 15.0.7, 256 bits)")).toBe(
      true,
    );
    expect(isSoftwareRendererString("Apple M3 Pro")).toBe(false);
    expect(isSoftwareRendererString("NVIDIA GeForce RTX 4080")).toBe(false);
    expect(isSoftwareRendererString(null)).toBe(false);
  });

  it("disables shadow maps and caps DPR to 1 on software WebGL while preserving envIntensity", () => {
    const profile = resolveQualityProfile({
      isSoftwareGl: true,
      isMobile: false,
      deviceMemory: 16,
      hardwareConcurrency: 12,
      reducedMotion: false,
    });
    expect(profile.tier).toBe("low");
    expect(profile.isSoftwareGl).toBe(true);
    expect(profile.dpr).toEqual([1, 1]);
    expect(profile.shadows).toBe(false);
    expect(profile.antialias).toBe(false);
    expect(profile.envIntensity).toBeGreaterThan(0);
  });

  it("selects high tier on capable desktop GPU and medium/low on constrained mobile", () => {
    const desktop = resolveQualityProfile({
      isSoftwareGl: false,
      isMobile: false,
      deviceMemory: 16,
      hardwareConcurrency: 8,
      reducedMotion: false,
    });
    expect(desktop.tier).toBe("high");
    expect(desktop.dpr).toEqual([1, 2]);
    expect(desktop.shadowMapSize).toBe(2048);

    const mobileLow = resolveQualityProfile({
      isSoftwareGl: false,
      isMobile: true,
      deviceMemory: 4,
      hardwareConcurrency: 4,
      reducedMotion: false,
    });
    expect(mobileLow.tier).toBe("low");
    expect(mobileLow.dpr).toEqual([1, 1.25]);
  });
});

