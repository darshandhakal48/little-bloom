"use client";

import type { JSX } from "react";

import { EditorialOverlay } from "../interface/editorial-overlay";
import { InteractiveControlsBar } from "../interface/interactive-controls-bar";
import { LoadingVeil } from "../interface/loading-veil";
import { OpeningInvitation } from "../interface/opening-invitation";
import { SenderCredit } from "../interface/sender-credit";
import { SkipIntro } from "../interface/skip-intro";
import { WebGLFallback } from "../interface/webgl-fallback";

import { ExperienceCanvas } from "./experience-canvas";
import { useExperience } from "./experience-provider";

export function CinematicExperience(): JSX.Element {
  const { state, veilRef } = useExperience();

  return (
    <main
      data-experience-state={state.phase}
      data-camera-preset={state.activePreset}
      data-timeline-run={state.timelineRunId}
      data-assets-ready={state.assetsReady ? "true" : "false"}
      className="relative h-[100dvh] w-full overflow-hidden bg-[#F6F1E9] select-none"
    >
      <ExperienceCanvas />

      <div
        ref={veilRef}
        aria-hidden="true"
        style={{ opacity: 0 }}
        className="pointer-events-none fixed inset-0 z-[5] bg-[#F6F1E9]"
      />

      <EditorialOverlay />
      <SkipIntro />
      <SenderCredit />
      <InteractiveControlsBar />
      <OpeningInvitation />
      <LoadingVeil />
      <WebGLFallback />
    </main>
  );
}

