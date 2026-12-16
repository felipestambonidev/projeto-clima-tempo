"use client";

import { useEffect } from "react";
import { skyStore } from "@/lib/sky/store";
import type { SkyState } from "@/lib/weather/sky";

export function SetSky({ sky }: { sky: SkyState }) {
  const { kind, night, sunFraction } = sky;

  useEffect(() => {
    skyStore.set({ kind, night, sunFraction });
  }, [kind, night, sunFraction]);

  return null;
}
