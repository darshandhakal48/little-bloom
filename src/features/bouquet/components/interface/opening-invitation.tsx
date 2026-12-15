"use client";

import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import type { JSX } from "react";

import { BRAND_CONFIG, INVITATION_COPY } from "../../config/brand";
import { useExperience } from "../experience/experience-provider";

function InvitationHeader({
  reducedMotion,
}: {
  reducedMotion: boolean;
}): JSX.Element {
  return (
    <motion.header
      initial={{ opacity: 0, y: reducedMotion ? 0 : 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: reducedMotion ? 0 : 0.7,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="flex flex-col items-center gap-3"
    >
      <div className="relative h-8 w-8 overflow-hidden rounded-full sm:h-9 sm:w-9">
        <Image
          src={BRAND_CONFIG.brandMarkPath}
          alt=""
          aria-hidden="true"
          fill
          sizes="36px"
          priority
          referrerPolicy="no-referrer"
          className="object-cover"
        />
      </div>
      <p className="font-sans text-[10px] font-medium uppercase tracking-[0.32em] text-[#7D6D63] sm:text-[11px]">
        {INVITATION_COPY.brandLabel}
      </p>
    </motion.header>
  );
}

function InvitationBody({
  reducedMotion,
  invitationAccepted,
  onOpen,
}: {
  reducedMotion: boolean;
  invitationAccepted: boolean;
  onOpen: () => void;
}): JSX.Element {
  return (
    <div className="flex max-w-lg flex-col items-center px-2">
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0, scaleX: reducedMotion ? 1 : 0.5 }}
        animate={{ opacity: 1, scaleX: 1 }}
        transition={{
          duration: reducedMotion ? 0 : 0.75,
          delay: reducedMotion ? 0 : 0.08,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="mb-8 h-px w-10 bg-[#D9C5A5]"
      />

      <motion.h1
        initial={{ opacity: 0, y: reducedMotion ? 0 : 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: reducedMotion ? 0 : 0.85,
          delay: reducedMotion ? 0 : 0.14,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="text-balance font-serif text-[clamp(2.2rem,5.4vw,3.65rem)] font-light leading-[1.12] tracking-[0.015em] text-[#2E2622]"
      >
        <span className="block">{INVITATION_COPY.headlineLead}</span>
        <span className="block italic text-[#463932]">
          {INVITATION_COPY.headlineAccent}
        </span>
      </motion.h1>

      <motion.p
        initial={{ opacity: 0, y: reducedMotion ? 0 : 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: reducedMotion ? 0 : 0.8,
          delay: reducedMotion ? 0 : 0.28,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="mt-6 max-w-[22rem] text-balance font-sans text-[14px] font-normal leading-[1.7] text-[#665951] sm:max-w-[26rem] sm:text-[15px]"
      >
        {INVITATION_COPY.description}
      </motion.p>

      <motion.div
        initial={{ opacity: 0, y: reducedMotion ? 0 : 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: reducedMotion ? 0 : 0.75,
          delay: reducedMotion ? 0 : 0.42,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="mt-10 sm:mt-11"
      >
        <button
          type="button"
          onClick={onOpen}
          disabled={invitationAccepted}
          aria-label={INVITATION_COPY.ctaAriaLabel}
          className="group relative inline-flex min-h-[48px] cursor-pointer items-center justify-center whitespace-nowrap border border-[#B98692]/60 bg-[#FAF6F0] px-7 py-3.5 font-serif text-[18px] font-normal italic tracking-[0.025em] text-[#2E2622] shadow-[0_12px_32px_-20px_rgba(46,38,34,0.28)] transition-[background-color,border-color,transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:border-[#B98692] hover:bg-[#F1E8DC] hover:shadow-[0_16px_36px_-22px_rgba(46,38,34,0.34)] active:translate-y-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B98692] disabled:cursor-default disabled:opacity-70 sm:px-9 sm:text-[19px]"
        >
          <span>{INVITATION_COPY.ctaLabel}</span>
        </button>
      </motion.div>
    </div>
  );
}

export function OpeningInvitation(): JSX.Element {
  const { state, reducedMotion, openSurprise } = useExperience();
  const visible =
    state.phase === "invitation" && !state.staticInspectPreset;

  return (
    <AnimatePresence>
      {visible && (
        <motion.section
          key="opening-invitation"
          aria-label="Gift invitation"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{
            opacity: 0,
            transition: {
              duration: reducedMotion ? 0 : 0.6,
              ease: [0.22, 1, 0.36, 1],
            },
          }}
          className="fixed inset-0 z-30 flex flex-col items-center justify-between overflow-hidden bg-[#F6F1E9] px-6 pb-[max(2rem,env(safe-area-inset-bottom))] pt-[max(2.25rem,env(safe-area-inset-top))] text-center sm:px-12 sm:py-12"
        >
          <InvitationHeader reducedMotion={reducedMotion} />
          <InvitationBody
            reducedMotion={reducedMotion}
            invitationAccepted={state.invitationAccepted}
            onOpen={openSurprise}
          />
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{
              duration: reducedMotion ? 0 : 0.8,
              delay: reducedMotion ? 0 : 0.55,
              ease: "easeOut",
            }}
            className="font-sans text-[10px] font-normal uppercase tracking-[0.28em] text-[#8E7F75]"
          >
            {INVITATION_COPY.footerWhisper}
          </motion.p>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
