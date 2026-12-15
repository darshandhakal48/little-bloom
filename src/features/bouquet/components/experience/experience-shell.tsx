"use client";

import type { JSX } from "react";

import { CinematicExperience } from "./cinematic-experience";
import { ExperienceProvider } from "./experience-provider";

export function ExperienceShell(): JSX.Element {
  return (
    <ExperienceProvider>
      <CinematicExperience />
    </ExperienceProvider>
  );
}

