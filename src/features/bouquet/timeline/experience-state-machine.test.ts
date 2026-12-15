import { describe, expect, it } from "vitest";

import {
  CINEMATIC_SCENE_ORDER,
  createInitialExperienceState,
  experienceReducer,
  isCinematicPlaying,
} from "./experience-state-machine";

const INTERACTIVE_READY = "interactive-ready";

describe("Phase 5 experienceStateMachine (Opening Invitation + Cinematic Reveal)", () => {
  it("starts on the opening invitation and keeps the bouquet hidden even after silent preloading finishes", () => {
    let state = createInitialExperienceState();
    expect(state.phase).toBe("invitation");
    expect(state.invitationAccepted).toBe(false);
    expect(state.assetsReady).toBe(false);

    state = experienceReducer(state, { type: "START_LOAD" });
    expect(state.phase).toBe("invitation");

    state = experienceReducer(state, { type: "LOAD_PROGRESS", progress: 65 });
    expect(state.phase).toBe("invitation");
    expect(state.progress).toBe(65);

    state = experienceReducer(state, { type: "LOAD_COMPLETE" });
    expect(state.phase).toBe("invitation");
    expect(state.assetsReady).toBe(true);
    expect(state.progress).toBe(100);
    expect(state.timelineRunId).toBe(0);
  });

  it("transitions from invitation to cinematic reveal on CTA activation and blocks duplicate clicks", () => {
    let state = createInitialExperienceState();
    state = experienceReducer(state, { type: "LOAD_COMPLETE" });

    state = experienceReducer(state, { type: "OPEN_SURPRISE" });
    expect(state.phase).toBe("introduction");
    expect(state.invitationAccepted).toBe(true);
    expect(state.activePreset).toBe("opening");
    expect(isCinematicPlaying(state.phase)).toBe(true);
    const runId = state.timelineRunId;
    expect(runId).toBe(1);

    const duplicate = experienceReducer(state, { type: "OPEN_SURPRISE" });
    expect(duplicate).toBe(state);
    expect(duplicate.timelineRunId).toBe(1);

    for (const scene of CINEMATIC_SCENE_ORDER) {
      state = experienceReducer(state, { type: "ENTER_SCENE", scene, runId });
      expect(state.phase).toBe(scene);
    }

    state = experienceReducer(state, { type: "COMPLETE_CINEMATIC", runId });
    expect(state.phase).toBe(INTERACTIVE_READY);
    expect(state.activePreset).toBe("hero");
    expect(isCinematicPlaying(state.phase)).toBe(false);
  });

  it("waits cleanly in loading if the recipient clicks the CTA before slow-network assets finish", () => {
    let state = createInitialExperienceState();
    state = experienceReducer(state, { type: "OPEN_SURPRISE" });
    expect(state.phase).toBe("loading");
    expect(state.invitationAccepted).toBe(true);

    expect(experienceReducer(state, { type: "OPEN_SURPRISE" })).toBe(state);

    state = experienceReducer(state, { type: "LOAD_COMPLETE" });
    expect(state.phase).toBe("ready");
    expect(state.assetsReady).toBe(true);

    state = experienceReducer(state, { type: "BEGIN_CINEMATIC" });
    expect(state.phase).toBe("introduction");
    expect(state.timelineRunId).toBe(1);
  });

  it("rejects stale scene callbacks after Skip and restarts cinematic directly on Replay without returning to invitation", () => {
    let state = createInitialExperienceState();
    state = experienceReducer(state, { type: "LOAD_COMPLETE" });
    state = experienceReducer(state, { type: "OPEN_SURPRISE" });
    const firstRunId = state.timelineRunId;

    state = experienceReducer(state, { type: "SKIP_INTRO" });
    expect(state.phase).toBe(INTERACTIVE_READY);
    expect(state.activePreset).toBe("hero");
    expect(state.skipped).toBe(true);
    expect(state.timelineRunId).toBeGreaterThan(firstRunId);

    const staleAttempt = experienceReducer(state, {
      type: "ENTER_SCENE",
      scene: "flower-detail",
      runId: firstRunId,
    });
    expect(staleAttempt.phase).toBe(INTERACTIVE_READY);

    const runBeforeReplay = state.timelineRunId;
    state = experienceReducer(state, { type: "REPLAY" });
    expect(state.phase).toBe("introduction");
    expect(state.activePreset).toBe("opening");
    expect(state.invitationAccepted).toBe(true);
    expect(state.progress).toBe(100);
    expect(state.retryCount).toBe(0);
    expect(state.timelineRunId).toBe(runBeforeReplay + 1);
  });

  it("routes reduced-motion users directly from invitation CTA to interactive-ready hero", () => {
    let state = createInitialExperienceState();
    state = experienceReducer(state, { type: "LOAD_COMPLETE" });
    state = experienceReducer(state, {
      type: "OPEN_SURPRISE",
      reducedMotion: true,
    });

    expect(state.phase).toBe(INTERACTIVE_READY);
    expect(state.activePreset).toBe("hero");
    expect(state.reducedMotionStatic).toBe(true);
    expect(state.invitationAccepted).toBe(true);
  });

  it("prevents invalid cinematic transitions prior to invitation acceptance or in fallback state", () => {
    const initial = createInitialExperienceState();
    expect(experienceReducer(initial, { type: "BEGIN_CINEMATIC" }).phase).toBe(
      "invitation",
    );
    expect(experienceReducer(initial, { type: "SKIP_INTRO" }).phase).toBe(
      "invitation",
    );

    const fallback = experienceReducer(initial, {
      type: "WEBGL_UNAVAILABLE",
      reason: "Unavailable",
    });
    expect(experienceReducer(fallback, { type: "OPEN_SURPRISE" }).phase).toBe(
      "fallback",
    );
    expect(experienceReducer(fallback, { type: "REPLAY" }).phase).toBe(
      "fallback",
    );
  });
});

