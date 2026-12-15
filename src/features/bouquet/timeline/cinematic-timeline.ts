import { gsap } from "gsap";

import { CINEMATIC_TOTAL_DURATION } from "../config/cinematic";
import type { CinematicScenePhase, ViewportProfile } from "../types/experience";

import {
  buildCinematicKeyframes,
  createHeroRigState,
  type CinematicRigState,
  type ResolvedCinematicKeyframes,
} from "./cinematic-config";

export interface CinematicTimelineCallbacks {
  onUpdate: (rig: Readonly<CinematicRigState>) => void;
  onSceneChange: (scene: CinematicScenePhase) => void;
  onComplete: () => void;
}

export interface BuiltCinematicTimeline {
  timeline: gsap.core.Timeline;
  rig: CinematicRigState;
  duration: number;
  seekSilently: (seconds: number) => void;
  snapToHero: () => void;
  destroy: () => void;
}

function populateCinematicScenes(
  tl: gsap.core.Timeline,
  rig: CinematicRigState,
  kf: ResolvedCinematicKeyframes,
  onSceneChange: (scene: CinematicScenePhase) => void,
): void {
  tl.addLabel("introduction", 0);
  tl.call(() => { onSceneChange("introduction"); }, undefined, 0);
  tl.to(rig, { ...kf.openingDrift, duration: 1.7, ease: "sine.inOut" }, 0);

  tl.addLabel("bouquet-reveal", 1.7);
  tl.call(() => { onSceneChange("bouquet-reveal"); }, undefined, 1.7);
  tl.to(
    rig,
    { ...kf.bouquetReveal, duration: 2.2, ease: "power2.inOut" },
    1.7,
  );

  tl.addLabel("flower-detail", 3.9);
  tl.call(() => { onSceneChange("flower-detail"); }, undefined, 3.9);
  tl.to(rig, { ...kf.flowerEntry, duration: 1.25, ease: "power2.inOut" }, 3.9);
  tl.to(rig, { ...kf.flowerDrift, duration: 1.75, ease: "sine.inOut" }, 5.15);

  tl.addLabel("ribbon-detail", 6.9);
  tl.call(() => { onSceneChange("ribbon-detail"); }, undefined, 6.9);
  tl.to(rig, { ...kf.ribbonEntry, duration: 1.2, ease: "power2.inOut" }, 6.9);
  tl.to(rig, { ...kf.ribbonDrift, duration: 1.3, ease: "sine.inOut" }, 8.1);

  tl.addLabel("hero-reveal", 9.4);
  tl.call(() => { onSceneChange("hero-reveal"); }, undefined, 9.4);
  tl.to(rig, { ...kf.heroFinal, duration: 2.3, ease: "power3.inOut" }, 9.4);
  tl.to(rig, { duration: 0.9, ease: "none" }, 11.7);
}

/**
 * Creates a deterministic, replayable GSAP master timeline (~12.6s) driving
 * camera position, lookAt target, FOV, studio lighting emphasis, and subtle
 * atmospheric ivory veil opacity without per-frame React state updates.
 */
export function createCinematicTimeline(
  viewport: ViewportProfile,
  callbacks: CinematicTimelineCallbacks,
): BuiltCinematicTimeline {
  gsap.ticker.lagSmoothing(0);

  const kf = buildCinematicKeyframes(viewport);
  const rig: CinematicRigState = { ...kf.openingStart };

  const emitUpdate = (): void => {
    callbacks.onUpdate(rig);
  };

  emitUpdate();

  const tl = gsap.timeline({
    paused: true,
    defaults: { overwrite: "auto" },
    onUpdate: emitUpdate,
    onComplete: () => {
      Object.assign(rig, kf.heroFinal);
      emitUpdate();
      callbacks.onComplete();
    },
  });

  populateCinematicScenes(tl, rig, kf, callbacks.onSceneChange);

  const seekSilently = (seconds: number): void => {
    const clamped = Math.max(0, Math.min(CINEMATIC_TOTAL_DURATION, seconds));
    tl.pause(clamped, true);
    emitUpdate();
  };

  const snapToHero = (): void => {
    tl.kill();
    const heroState = createHeroRigState(viewport);
    Object.assign(rig, heroState);
    emitUpdate();
  };

  const destroy = (): void => {
    tl.kill();
  };

  return {
    timeline: tl,
    rig,
    duration: CINEMATIC_TOTAL_DURATION,
    seekSilently,
    snapToHero,
    destroy,
  };
}

