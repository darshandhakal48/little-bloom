"use client";

import { Canvas } from "@react-three/fiber";
import { Component, type ErrorInfo, type JSX, type ReactNode } from "react";
import * as THREE from "three";

import { isInteractionAllowed } from "../../config/interaction";
import { BouquetViewer } from "../viewer/bouquet-viewer";

import { useExperience } from "./experience-provider";

interface ErrorBoundaryProps {
  onError: (message: string) => void;
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class CanvasErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, _info: ErrorInfo): void {
    this.props.onError(error.message || "Unable to initialize the 3D studio.");
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return null;
    }
    return this.props.children;
  }
}

function getCanvasVisibilityClass(
  isHiddenForInvitation: boolean,
  interactive: boolean,
): string {
  if (isHiddenForInvitation) {
    return "pointer-events-none invisible opacity-0";
  }
  if (interactive) {
    return "visible opacity-100 cursor-grab active:cursor-grabbing";
  }
  return "visible opacity-100 cursor-default";
}

export function ExperienceCanvas(): JSX.Element | null {
  const { state, dispatch, quality, webgl } = useExperience();

  if (!webgl.checked || !webgl.supported || state.phase === "fallback") {
    return null;
  }

  const interactive = isInteractionAllowed(
    state.phase,
    state.staticInspectPreset,
  );
  const isHiddenForInvitation =
    state.phase === "invitation" && !state.staticInspectPreset;
  const visibilityClass = getCanvasVisibilityClass(
    isHiddenForInvitation,
    interactive,
  );

  return (
    <div
      aria-hidden={isHiddenForInvitation}
      className={`relative h-full w-full touch-none ${visibilityClass}`}
      aria-label="Interactive 3D floral bouquet studio"
      role="img"
    >
      <CanvasErrorBoundary
        key={`studio-canvas-${state.retryCount}`}
        onError={(message) => { dispatch({ type: "LOAD_ERROR", message }); }}
      >
        <Canvas
          frameloop="demand"
          dpr={quality.dpr}
          shadows={quality.shadows ? "percentage" : false}
          camera={{
            fov: 32,
            near: 0.08,
            far: 60,
            position: [0.48, 1.36, 4.72],
          }}
          gl={{
            antialias: quality.antialias,
            alpha: false,
            powerPreference: "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.02,
            outputColorSpace: THREE.SRGBColorSpace,
            preserveDrawingBuffer: false,
          }}
          onCreated={({ gl, invalidate }) => {
            const canvas = gl.domElement;
            const handleLost = (event: Event): void => {
              event.preventDefault();
              dispatch({
                type: "LOAD_ERROR",
                message: "The graphics context was interrupted.",
              });
            };
            const handleRestored = (): void => {
              dispatch({ type: "RETRY" });
              invalidate();
            };
            canvas.addEventListener("webglcontextlost", handleLost, false);
            canvas.addEventListener(
              "webglcontextrestored",
              handleRestored,
              false,
            );
          }}
        >
          <BouquetViewer />
        </Canvas>
      </CanvasErrorBoundary>
    </div>
  );
}

