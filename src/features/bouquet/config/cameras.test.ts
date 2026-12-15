import { describe, expect, it } from "vitest";

import { computeViewportProfile } from "../hooks/use-viewport-profile";

import {
  DESKTOP_CAMERA_PRESETS,
  isCameraPresetId,
  MOBILE_PORTRAIT_CAMERA_PRESETS,
  resolveCameraPreset,
} from "./cameras";

describe("camera preset resolution", () => {
  it("validates supported preset ids accurately", () => {
    expect(isCameraPresetId("hero")).toBe(true);
    expect(isCameraPresetId("bouquet")).toBe(true);
    expect(isCameraPresetId("flower")).toBe(true);
    expect(isCameraPresetId("ribbon")).toBe(true);
    expect(isCameraPresetId("opening")).toBe(true);
    expect(isCameraPresetId("invalid")).toBe(false);
    expect(isCameraPresetId(null)).toBe(false);
  });

  it("returns desktop hero preset directly for wide 1440x900 desktop", () => {
    const vp = computeViewportProfile(1440, 900);
    const resolved = resolveCameraPreset("hero", vp);
    expect(resolved).toEqual(DESKTOP_CAMERA_PRESETS.hero);
  });

  it("pulls back portrait camera cleanly for narrow mobile viewports (375x812, 390x844, 430x932)", () => {
    const narrow = computeViewportProfile(375, 812);
    const standard = computeViewportProfile(390, 844);
    const large = computeViewportProfile(430, 932);

    const resNarrow = resolveCameraPreset("hero", narrow);
    const resStandard = resolveCameraPreset("hero", standard);
    const resLarge = resolveCameraPreset("hero", large);

    expect(resNarrow.fov).toBe(MOBILE_PORTRAIT_CAMERA_PRESETS.hero.fov);
    expect(resNarrow.position[2]).toBeGreaterThanOrEqual(
      MOBILE_PORTRAIT_CAMERA_PRESETS.hero.position[2],
    );
    expect(resStandard.position[2]).toBeGreaterThan(
      DESKTOP_CAMERA_PRESETS.hero.position[2],
    );
    expect(resLarge.position[2]).toBeGreaterThan(
      DESKTOP_CAMERA_PRESETS.hero.position[2],
    );
  });
});

