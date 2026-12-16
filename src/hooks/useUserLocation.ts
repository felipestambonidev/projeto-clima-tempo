"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { locateUser, type LocateState } from "@/lib/geolocation";
import {
  clearLastLocation,
  parseLastLocation,
  readLastLocationRaw,
  saveLastLocation,
  subscribeLastLocation,
} from "@/lib/last-location";
import type { UnitSystem, UserLocation } from "@/lib/weather/types";

/** Pede a localização ao montar. `cached` é o último lugar guardado neste aparelho. */
export function useUserLocation(units: UnitSystem) {
  const [state, setState] = useState<LocateState>({ status: "locating" });
  const run = useRef(0);

  const raw = useSyncExternalStore(subscribeLastLocation, readLastLocationRaw, () => null);
  const stored = useMemo(() => parseLastLocation(raw), [raw]);
  const cached = stored && stored.units === units ? stored.data : null;

  const start = useCallback(
    (isCurrent: () => boolean) => {
      const id = ++run.current;
      const current = () => isCurrent() && run.current === id;

      locateUser(units, (data: UserLocation) => {
        if (current()) setState({ status: "ready", data, approximate: true });
      }).then((next) => {
        if (!current()) return;
        setState(next);
        if (next.status === "ready") {
          saveLastLocation({ units, data: next.data, approximate: Boolean(next.approximate) });
        } else if (next.status === "denied") {
          clearLastLocation();
        }
      });
    },
    [units],
  );

  useEffect(() => {
    let active = true;
    start(() => active);
    return () => {
      active = false;
    };
  }, [start]);

  const retry = useCallback(() => {
    setState({ status: "locating" });
    start(() => true);
  }, [start]);

  return { state, retry, cached };
}
