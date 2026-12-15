"use client";

import { RotateCcw } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { JSX } from "react";

import { UI_LABELS } from "../../config/microcopy";
import { useExperience } from "../experience/experience-provider";

export function InteractiveControlsBar(): JSX.Element {
  const { state, reducedMotion, resetView, replay } = useExperience();
  const visible =
    state.phase === "interactive-ready" && !state.staticInspectPreset;

  return (
    <AnimatePresence>
      {visible && (
        <motion.nav
          key="interactive-controls-bar"
          aria-label="Bouquet view controls"
          initial={{ opacity: 0, y: reducedMotion ? 0 : 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: reducedMotion ? 0 : 4 }}
          transition={{ duration: reducedMotion ? 0 : 0.55, ease: "easeOut" }}
          className="pointer-events-auto fixed bottom-[max(0.6rem,env(safe-area-inset-bottom))] left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap sm:bottom-8 sm:left-auto sm:right-10 sm:translate-x-0"
        >
          <button
            type="button"
            onClick={resetView}
            aria-label={UI_LABELS.resetViewAria}
            className="group inline-flex min-h-[40px] shrink-0 items-center whitespace-nowrap px-3 py-2 font-sans text-[10px] font-medium uppercase tracking-[0.22em] text-[#6F635B]/85 transition-colors duration-300 hover:text-[#2E2622] focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#B98692]"
          >
            <span className="border-b border-transparent pb-0.5 transition-colors duration-300 group-hover:border-[#2E2622]/35">
              {UI_LABELS.resetView}
            </span>
          </button>

          {!state.reducedMotionStatic && (
            <>
              <span
                aria-hidden="true"
                className="select-none text-[10px] text-[#6F635B]/35"
              >
                &middot;
              </span>
              <button
                type="button"
                onClick={replay}
                aria-label={UI_LABELS.replayAria}
                className="group inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap px-3 py-2 font-sans text-[10px] font-medium uppercase tracking-[0.22em] text-[#6F635B]/85 transition-colors duration-300 hover:text-[#2E2622] focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#B98692]"
              >
                <RotateCcw
                  className="h-3 w-3 shrink-0 stroke-[1.5] text-[#6F635B]/75 transition-transform duration-500 group-hover:-rotate-45 group-hover:text-[#2E2622]"
                  aria-hidden="true"
                />
                <span className="border-b border-transparent pb-0.5 transition-colors duration-300 group-hover:border-[#2E2622]/35">
                  {UI_LABELS.replay}
                </span>
              </button>
            </>
          )}
        </motion.nav>
      )}
    </AnimatePresence>
  );
}

