"use client";

import { useSyncExternalStore } from "react";

import { detectWebGLCapability } from "../config/quality";

export interface WebGLSupportState {
  checked: boolean;
  supported: boolean;
  isSoftwareGl: boolean;
  rendererString: string;
}

const SERVER_SNAPSHOT: WebGLSupportState = {
  checked: false,
  supported: true,
  isSoftwareGl: false,
  rendererString: "",
};

const FORCED_FALLBACK_SNAPSHOT: WebGLSupportState = {
  checked: true,
  supported: false,
  isSoftwareGl: false,
  rendererString: "forced-fallback",
};

let cachedClientSnapshot: WebGLSupportState | null = null;

function subscribeNoop(): () => void {
  return () => {};
}

function getClientWebGLSnapshot(): WebGLSupportState {
  if (cachedClientSnapshot) {
    return cachedClientSnapshot;
  }
  const cap = detectWebGLCapability();
  cachedClientSnapshot = {
    checked: true,
    supported: cap.supported,
    isSoftwareGl: cap.isSoftwareGl,
    rendererString: cap.rendererString,
  };
  return cachedClientSnapshot;
}

function getServerWebGLSnapshot(): WebGLSupportState {
  return SERVER_SNAPSHOT;
}

export function useWebGLSupport(forceFallback = false): WebGLSupportState {
  const detected = useSyncExternalStore(
    subscribeNoop,
    getClientWebGLSnapshot,
    getServerWebGLSnapshot,
  );

  if (forceFallback && detected.checked) {
    return FORCED_FALLBACK_SNAPSHOT;
  }

  return detected;
}

