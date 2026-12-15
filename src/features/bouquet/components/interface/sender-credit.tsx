"use client";

import { AnimatePresence, motion } from "motion/react";
import type { JSX } from "react";

import { formatSenderSignature, SENDER_CONFIG } from "../../config/brand";
import { useExperience } from "../experience/experience-provider";

export function SenderCredit(): JSX.Element {
  const { state, reducedMotion } = useExperience();
  const visible =
    state.phase === "interactive-ready" && !state.staticInspectPreset;

  return (
    <AnimatePresence>
      {visible && (
        <motion.aside
          key="sender-credit-desktop"
          aria-label="Gift sender attribution"
          initial={{ opacity: 0, y: reducedMotion ? 0 : 6 }}
          animate={{
            opacity: 1,
            y: 0,
            transition: {
              duration: reducedMotion ? 0 : 0.85,
              delay: reducedMotion ? 0 : 1.0,
              ease: [0.22, 1, 0.36, 1],
            },
          }}
          exit={{
            opacity: 0,
            transition: {
              duration: reducedMotion ? 0 : 0.3,
              ease: "easeOut",
            },
          }}
          className="pointer-events-none fixed bottom-8 left-10 z-20 hidden flex-col items-start text-left sm:flex"
        >
          <span className="font-sans text-[9px] font-normal uppercase tracking-[0.22em] text-[#7D6D63]/80">
            {SENDER_CONFIG.prefix}
          </span>
          <span className="mt-0.5 font-serif text-[16px] font-normal italic tracking-[0.02em] text-[#463932]/90">
            {formatSenderSignature()}
          </span>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

