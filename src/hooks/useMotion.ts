"use client";

import type { RefObject } from "react";
import { gsap, useGSAP } from "@/lib/gsap";

interface UseMotionOptions {
  scope: RefObject<Element | null>;
  dependencies?: unknown[];
}

/** useGSAP com matchMedia: `reduced` é true quando o sistema pede menos movimento. */
export function useMotion(setup: (reduced: boolean) => void, options: UseMotionOptions) {
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(
        {
          full: "(prefers-reduced-motion: no-preference)",
          reduced: "(prefers-reduced-motion: reduce)",
        },
        (context) => {
          setup(Boolean(context.conditions?.reduced));
        },
      );
      return () => mm.revert();
    },
    { scope: options.scope, dependencies: options.dependencies },
  );
}
