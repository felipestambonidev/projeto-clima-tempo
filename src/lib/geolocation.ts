import type { UnitSystem, UserLocation } from "@/lib/weather/types";

export type LocateState =
  | { status: "locating" }
  | { status: "denied" }
  | { status: "unavailable" }
  | { status: "error" }
  | { status: "ready"; data: UserLocation; approximate?: boolean };

declare global {
  interface Window {
    /** Pedido de posição iniciado pelo script inline do layout. */
    __geo?: Promise<GeolocationPosition>;
  }
}

const PERMISSION_DENIED = 1;
const APPROXIMATE_AFTER_MS = 1200;

export const POSITION_OPTIONS: PositionOptions = {
  enableHighAccuracy: false,
  timeout: 12_000,
  // aceita uma posição de até 1 hora para responder sem esperar o GPS
  maximumAge: 60 * 60_000,
};

function getPosition(): Promise<GeolocationPosition> {
  if (window.__geo) {
    const early = window.__geo;
    window.__geo = undefined;
    return early;
  }
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, POSITION_OPTIONS);
  });
}

async function fetchLocation(
  params: Record<string, string>,
  units: UnitSystem,
): Promise<UserLocation | null> {
  const query = new URLSearchParams(params);
  if (units === "imperial") query.set("un", "imperial");

  try {
    const response = await fetch(`/api/localizacao?${query.toString()}`);
    return response.ok ? ((await response.json()) as UserLocation) : null;
  } catch {
    return null;
  }
}

/**
 * Pede a posição ao navegador. Se ela demorar, `onApproximate` recebe uma posição
 * aproximada pelo IP. Se a permissão for negada, o IP não é usado.
 */
export async function locateUser(
  units: UnitSystem,
  onApproximate?: (data: UserLocation) => void,
): Promise<LocateState> {
  const hasGeolocation = typeof navigator !== "undefined" && "geolocation" in navigator;

  let settled = false;
  let approximate: UserLocation | null = null;

  const timer = setTimeout(
    async () => {
      const data = await fetchLocation({ ip: "1" }, units);
      if (data && !settled) {
        approximate = data;
        onApproximate?.(data);
      }
    },
    hasGeolocation ? APPROXIMATE_AFTER_MS : 0,
  );

  try {
    if (!hasGeolocation) throw new Error("sem geolocalização");

    const { coords } = await getPosition();
    settled = true;
    const data = await fetchLocation(
      { lat: String(coords.latitude), lon: String(coords.longitude) },
      units,
    );
    return data ? { status: "ready", data } : { status: "error" };
  } catch (error) {
    settled = true;
    const code = (error as { code?: number } | null)?.code;
    if (code === PERMISSION_DENIED) return { status: "denied" };

    const fallback = approximate ?? (await fetchLocation({ ip: "1" }, units));
    if (fallback) return { status: "ready", data: fallback, approximate: true };
    return { status: hasGeolocation ? "error" : "unavailable" };
  } finally {
    clearTimeout(timer);
  }
}
