import { describe, expect, it } from "vitest";

import {
  createInitialExperienceState,
  experienceReducer,
} from "./experience-state";

describe("experienceReducer core lifecycle", () => {
  it("starts in invitation phase with monotonic silent progress", () => {
    const initial = createInitialExperienceState();
    expect(initial.phase).toBe("invitation");
    expect(initial.activePreset).toBe("opening");
    expect(initial.progress).toBe(0);
    expect(initial.assetsReady).toBe(false);
    expect(initial.errorMessage).toBeNull();

    let state = experienceReducer(initial, { type: "START_LOAD" });
    expect(state.phase).toBe("invitation");
    expect(state.progress).toBe(5);

    state = experienceReducer(state, { type: "LOAD_PROGRESS", progress: 64.4 });
    expect(state.progress).toBe(64);

    state = experienceReducer(state, { type: "LOAD_PROGRESS", progress: 20 });
    expect(state.progress).toBe(64);

    state = experienceReducer(state, { type: "LOAD_PROGRESS", progress: 140 });
    expect(state.progress).toBe(100);

    state = experienceReducer(state, { type: "LOAD_COMPLETE" });
    expect(state.phase).toBe("invitation");
    expect(state.assetsReady).toBe(true);
    expect(state.progress).toBe(100);
  });

  it("handles load errors and increments retryCount on RETRY", () => {
    let state = createInitialExperienceState();
    state = experienceReducer(state, { type: "OPEN_SURPRISE" });
    expect(state.phase).toBe("loading");

    state = experienceReducer(state, {
      type: "LOAD_ERROR",
      message: "GLB network timeout",
    });
    expect(state.phase).toBe("error");
    expect(state.errorMessage).toBe("GLB network timeout");

    expect(experienceReducer(state, { type: "LOAD_COMPLETE" }).phase).toBe(
      "error",
    );

    state = experienceReducer(state, { type: "RETRY" });
    expect(state.phase).toBe("loading");
    expect(state.progress).toBe(0);
    expect(state.errorMessage).toBeNull();
    expect(state.retryCount).toBe(1);
  });

  it("enters fallback cleanly when WebGL is unavailable and stays there on late progress", () => {
    let state = createInitialExperienceState();
    state = experienceReducer(state, {
      type: "WEBGL_UNAVAILABLE",
      reason: "No WebGL2 context",
    });
    expect(state.phase).toBe("fallback");
    expect(state.errorMessage).toBe("No WebGL2 context");

    expect(
      experienceReducer(state, { type: "LOAD_PROGRESS", progress: 50 }).phase,
    ).toBe("fallback");
    expect(experienceReducer(state, { type: "LOAD_COMPLETE" }).phase).toBe(
      "fallback",
    );
  });

  it("updates active camera preset independently of phase", () => {
    let state = createInitialExperienceState();
    state = experienceReducer(state, {
      type: "SET_CAMERA_PRESET",
      preset: "ribbon",
    });
    expect(state.activePreset).toBe("ribbon");
  });
});

