"use client";

import Image from "next/image";
import type { JSX } from "react";

import { BRAND_CONFIG } from "../../config/brand";
import { useExperience } from "../experience/experience-provider";

export function LoadingVeil(): JSX.Element {
  const { state, reducedMotion } = useExperience();
  const isVisible = state.phase === "loading";

  const transitionClass = reducedMotion
    ? ""
    : "transition-opacity duration-500 ease-out";

  return (
    <div
      aria-hidden={!isVisible}
      role={isVisible ? "status" : undefined}
      aria-live="polite"
      className={`pointer-events-none fixed inset-0 z-30 flex flex-col items-center justify-center bg-[#F6F1E9] ${transitionClass} ${
        isVisible ? "opacity-100" : "opacity-0"
      }`}
    >
      <div className="flex flex-col items-center gap-5 px-6 text-center">
        <div className="relative h-8 w-8 overflow-hidden rounded-full">
          <Image
            src={BRAND_CONFIG.brandMarkPath}
            alt=""
            aria-hidden="true"
            fill
            sizes="32px"
            referrerPolicy="no-referrer"
            className="object-cover"
          />
        </div>

        <p className="font-serif text-[26px] font-light tracking-[0.06em] text-[#2E2622] sm:text-[32px]">
          {BRAND_CONFIG.name}
        </p>

        <div className="h-px w-36 overflow-hidden bg-[#2E2622]/15">
          <div
            className={`h-full bg-[#B98692] ${
              reducedMotion ? "" : "transition-all duration-300 ease-out"
            }`}
            style={{ width: `${Math.max(12, Math.min(100, state.progress))}%` }}
          />
        </div>

        <p className="font-sans text-[10px] uppercase tracking-[0.26em] text-[#6F635B]">
          Preparing your bloom
        </p>
      </div>
    </div>
  );
}

