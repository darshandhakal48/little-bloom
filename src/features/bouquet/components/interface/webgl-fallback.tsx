"use client";

import { RotateCcw } from "lucide-react";
import Image from "next/image";
import type { JSX } from "react";

import {
  BRAND_CONFIG,
  formatSenderSignature,
  INVITATION_COPY,
  SENDER_CONFIG,
} from "../../config/brand";
import { useExperience } from "../experience/experience-provider";

export function WebGLFallback(): JSX.Element | null {
  const { state, retry } = useExperience();

  if (state.phase !== "fallback" && state.phase !== "error") {
    return null;
  }

  const isError = state.phase === "error";

  return (
    <section
      role="status"
      aria-live="polite"
      aria-label="A Little Bloom static bouquet presentation"
      className="fixed inset-0 z-40 flex flex-col items-center justify-between overflow-y-auto bg-[#F6F1E9] px-6 pb-[max(1.75rem,env(safe-area-inset-bottom))] pt-[max(1.75rem,env(safe-area-inset-top))] text-center sm:px-12 sm:py-10"
    >
      <header className="flex flex-col items-center gap-2">
        <p className="font-sans text-[10px] font-medium uppercase tracking-[0.3em] text-[#7D6D63]">
          {BRAND_CONFIG.name}
        </p>
      </header>

      <div className="my-4 flex max-w-md flex-col items-center">
        <div className="relative aspect-[3/4] w-[220px] overflow-hidden bg-[#F6F1E9] sm:w-[270px]">
          <Image
            src={BRAND_CONFIG.fallbackBouquetPath}
            alt={BRAND_CONFIG.ogImageAlt}
            fill
            priority
            sizes="(max-width: 640px) 220px, 270px"
            referrerPolicy="no-referrer"
            className="object-contain"
          />
        </div>

        <h1 className="mt-4 font-serif text-[28px] font-light italic leading-tight tracking-[0.02em] text-[#2E2622] sm:text-[34px]">
          {isError
            ? "The bouquet paused for a moment"
            : INVITATION_COPY.headlineFull}
        </h1>

        <p className="mt-3 max-w-sm font-sans text-[13px] leading-relaxed text-[#665951]">
          {isError
            ? (state.errorMessage ??
              "We could not finish loading the interactive 3D bouquet.")
            : "Some things are better given as a surprise. Open this link in a browser with WebGL enabled to rotate and explore the 3D bouquet."}
        </p>

        {isError && (
          <button
            type="button"
            onClick={retry}
            className="mt-6 inline-flex min-h-[44px] cursor-pointer items-center gap-2 whitespace-nowrap border border-[#B98692]/60 bg-[#FAF6F0] px-6 py-2.5 font-sans text-[11px] font-medium uppercase tracking-[0.22em] text-[#2E2622] transition-colors hover:border-[#B98692] hover:bg-[#EDE4D7]/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B98692]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Try again
          </button>
        )}
      </div>

      <footer className="flex flex-col items-center">
        <p className="font-sans text-[9px] uppercase tracking-[0.22em] text-[#7D6D63]/85">
          {SENDER_CONFIG.prefix}
        </p>
        <p className="mt-0.5 font-serif text-[16px] italic text-[#463932]/90">
          {formatSenderSignature()}
        </p>
      </footer>
    </section>
  );
}

