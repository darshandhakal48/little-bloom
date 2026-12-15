"use client";

import { AnimatePresence, motion } from "motion/react";
import type { JSX } from "react";

import { UI_LABELS } from "../../config/microcopy";
import { isCinematicPlaying } from "../../timeline/experience-state-machine";
import { useExperience } from "../experience/experience-provider";

export function SkipIntro(): JSX.Element {
  const { state, reducedMotion, skipIntro } = useExperience();
  const visible = isCinematicPlaying(state.phase) && !state.staticInspectPreset;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="skip-intro-control"
          initial={{ opacity: 0, y: reducedMotion ? 0 : 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: reducedMotion ? 0 : 4 }}
          transition={{ duration: reducedMotion ? 0 : 0.45, ease: "easeOut" }}
          className="pointer-events-auto fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-1/2 z-20 -translate-x-1/2 sm:bottom-8 sm:left-auto sm:right-10 sm:translate-x-0"
        >
          <button
            type="button"
            onClick={skipIntro}
            aria-label={UI_LABELS.skipIntroAria}
            className="group inline-flex min-h-[40px] items-center gap-2 px-4 py-2 font-sans text-[10px] font-medium uppercase tracking-[0.24em] text-[#6F635B]/85 transition-colors duration-300 hover:text-[#2E2622] focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#B98692]"
          >
            <span className="border-b border-transparent pb-0.5 transition-colors duration-300 group-hover:border-[#2E2622]/35">
              {UI_LABELS.skipIntro}
            </span>
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

