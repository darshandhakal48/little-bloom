"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState, type JSX } from "react";

import { formatSenderSignature, SENDER_CONFIG } from "../../config/brand";
import { INTERACTION_HINT_AUTO_HIDE_MS } from "../../config/interaction";
import {
  EDITORIAL_BRAND,
  getEditorialCopyForPhase,
  UI_LABELS,
  type SceneEditorialCopy,
} from "../../config/microcopy";
import type { CameraPresetId, ExperiencePhase } from "../../types/experience";
import { useExperience } from "../experience/experience-provider";

const HIDDEN_PHASES = new Set<ExperiencePhase>([
  "fallback",
  "error",
  "initializing",
  "invitation",
  "loading",
]);

function StaticInspectOverlay({
  activePreset,
}: {
  activePreset: CameraPresetId;
}): JSX.Element {
  const isDetailShot = activePreset === "flower" || activePreset === "ribbon";

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between px-6 pb-[max(1.75rem,env(safe-area-inset-bottom))] pt-[max(1.75rem,env(safe-area-inset-top))] sm:px-12 sm:py-9">
      <header className="flex flex-col items-center text-center">
        <h1 className="font-serif text-[25px] font-light tracking-[0.07em] text-[#2E2622]/90 sm:text-[31px]">
          {EDITORIAL_BRAND.title}
        </h1>
      </header>

      {!isDetailShot && (
        <div className="flex flex-col items-center text-center">
          <p className="font-sans text-[9px] font-normal uppercase tracking-[0.22em] text-[#6F635B]/80 sm:text-[10px] sm:tracking-[0.26em]">
            {EDITORIAL_BRAND.botanicalCaption}
          </p>
        </div>
      )}
    </div>
  );
}

function EditorialHeader({
  phase,
  copy,
  showWordmark,
  reducedMotion,
}: {
  phase: ExperiencePhase;
  copy: SceneEditorialCopy | null;
  showWordmark: boolean;
  reducedMotion: boolean;
}): JSX.Element {
  const textDuration = reducedMotion ? 0 : 0.7;
  const wordmarkTransition = reducedMotion
    ? ""
    : "transition-opacity duration-700 ease-out";

  return (
    <header className="relative z-10 flex flex-col items-center gap-2 text-center">
      <h1
        className={`font-serif text-[24px] font-light tracking-[0.08em] text-[#2E2622]/90 sm:text-[30px] ${wordmarkTransition} ${
          showWordmark ? "opacity-100" : "opacity-0"
        }`}
      >
        {EDITORIAL_BRAND.title}
      </h1>

      <div className="min-h-[2.25rem]">
        <AnimatePresence mode="wait">
          {copy?.placement === "upper" && (
            <motion.p
              key={`${phase}-upper`}
              initial={{ opacity: 0, y: reducedMotion ? 0 : 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: reducedMotion ? 0 : -6 }}
              transition={{
                duration: textDuration,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="font-serif text-[21px] font-normal italic tracking-[0.02em] text-[#4A3D36]/92 sm:text-[26px]"
            >
              {copy.line}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}

function EditorialSenderSignature({
  isInteractiveReady,
  reducedMotion,
}: {
  isInteractiveReady: boolean;
  reducedMotion: boolean;
}): JSX.Element {
  return (
    <AnimatePresence>
      {isInteractiveReady && (
        <motion.p
          key="sender-credit-mobile"
          initial={{ opacity: 0, y: reducedMotion ? 0 : 4 }}
          animate={{
            opacity: 1,
            y: 0,
            transition: {
              duration: reducedMotion ? 0 : 0.85,
              delay: reducedMotion ? 0 : 1.0,
              ease: [0.22, 1, 0.36, 1],
            },
          }}
          exit={{ opacity: 0 }}
          className="mt-0.5 font-sans text-[10px] font-normal tracking-[0.04em] text-[#7D6D63]/85 sm:hidden"
        >
          {SENDER_CONFIG.prefix}{" "}
          <span className="font-serif text-[13px] italic text-[#463932]/92">
            {formatSenderSignature()}
          </span>
        </motion.p>
      )}
    </AnimatePresence>
  );
}

function EditorialFooter({
  copy,
  showHint,
  isInteractiveReady,
  reducedMotion,
}: {
  copy: SceneEditorialCopy | null;
  showHint: boolean;
  isInteractiveReady: boolean;
  reducedMotion: boolean;
}): JSX.Element {
  const enterY = reducedMotion ? 0 : 8;
  const exitY = reducedMotion ? 0 : -5;
  const enterDur = reducedMotion ? 0 : 0.55;
  const exitDur = reducedMotion ? 0 : 0.25;

  return (
    <div className="relative z-10 flex flex-col items-center gap-1 text-center">
      <div className="min-h-[2.25rem]">
        <AnimatePresence mode="wait">
          {copy?.placement === "lower" && (
            <motion.div
              key={copy.line}
              initial={{ opacity: 0, y: enterY }}
              animate={{
                opacity: 1,
                y: 0,
                transition: { duration: enterDur, ease: [0.22, 1, 0.36, 1] },
              }}
              exit={{
                opacity: 0,
                y: exitY,
                transition: { duration: exitDur, ease: "easeOut" },
              }}
              className="flex flex-col items-center gap-0.5"
            >
              <p className="font-serif text-[20px] font-normal italic tracking-[0.02em] text-[#3F342E]/92 sm:text-[25px]">
                {copy.line}
              </p>
              {copy.secondaryLine && (
                <motion.p
                  initial={{ opacity: 0, y: reducedMotion ? 0 : 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: enterDur,
                    delay: reducedMotion ? 0 : 0.12,
                    ease: "easeOut",
                  }}
                  className="font-serif text-[15px] font-light italic tracking-[0.02em] text-[#5F524A]/85 sm:text-[18px]"
                >
                  {copy.secondaryLine}
                </motion.p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="min-h-[0.95rem]">
        <AnimatePresence>
          {showHint && (
            <motion.p
              key="interaction-hint"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{
                duration: reducedMotion ? 0 : 0.65,
                ease: "easeOut",
              }}
              className="font-sans text-[9px] font-normal uppercase tracking-[0.2em] text-[#6F635B]/75 sm:text-[10px] sm:tracking-[0.22em]"
            >
              {UI_LABELS.interactionHint}
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      <EditorialSenderSignature
        isInteractiveReady={isInteractiveReady}
        reducedMotion={reducedMotion}
      />
    </div>
  );
}

export function EditorialOverlay(): JSX.Element | null {
  const { state, reducedMotion, hasInteracted } = useExperience();
  const [hintTimedOutRun, setHintTimedOutRun] = useState<number>(-1);

  const isInteractiveReady =
    state.phase === "interactive-ready" && !state.staticInspectPreset;

  useEffect(() => {
    if (!isInteractiveReady || hasInteracted) {
      return;
    }
    const runId = state.timelineRunId;
    const timer = window.setTimeout(() => {
      setHintTimedOutRun(runId);
    }, INTERACTION_HINT_AUTO_HIDE_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [isInteractiveReady, hasInteracted, state.timelineRunId]);

  if (HIDDEN_PHASES.has(state.phase)) {
    return null;
  }

  if (state.staticInspectPreset) {
    return <StaticInspectOverlay activePreset={state.activePreset} />;
  }

  const copy = getEditorialCopyForPhase(state.phase, state.reducedMotionStatic);
  const showWordmark = copy ? copy.showWordmark : state.phase === "ready";
  const showBottomMist =
    state.phase === "flower-detail" || state.phase === "bouquet-reveal";
  const showTopMist = state.phase === "ribbon-detail";
  const showHint =
    Boolean(copy?.showInteractionHint) &&
    !hasInteracted &&
    hintTimedOutRun !== state.timelineRunId;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between px-6 pb-[max(3.4rem,calc(env(safe-area-inset-bottom)+2.85rem))] pt-[max(1.5rem,env(safe-area-inset-top))] sm:px-12 sm:py-9"
      aria-live="polite"
    >
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-x-0 top-0 h-32 bg-gradient-to-b from-[#F6F1E9]/88 via-[#F6F1E9]/45 to-transparent transition-opacity duration-700 ${
          showTopMist ? "opacity-100" : "opacity-0"
        }`}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#F6F1E9]/90 via-[#F6F1E9]/48 to-transparent transition-opacity duration-700 ${
          showBottomMist ? "opacity-100" : "opacity-0"
        }`}
      />

      <EditorialHeader
        phase={state.phase}
        copy={copy}
        showWordmark={showWordmark}
        reducedMotion={reducedMotion}
      />

      <EditorialFooter
        copy={copy}
        showHint={showHint}
        isInteractiveReady={isInteractiveReady}
        reducedMotion={reducedMotion}
      />
    </div>
  );
}
