export type SkyKind =
  | "clear"
  | "partly"
  | "cloudy"
  | "fog"
  | "drizzle"
  | "rain"
  | "heavy-rain"
  | "snow"
  | "storm";

export interface SkyState {
  kind: SkyKind;
  night: boolean;
  /** 0 no nascer do sol, 1 no pôr do sol. */
  sunFraction: number;
}

export const DEFAULT_SKY: SkyState = { kind: "partly", night: false, sunFraction: 0.28 };

export function getSkyKind(code: number): SkyKind {
  if (code >= 95) return "storm";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  if (code === 65 || code === 82) return "heavy-rain";
  if ((code >= 61 && code <= 67) || code === 80 || code === 81) return "rain";
  if (code >= 51 && code <= 57) return "drizzle";
  if (code === 45 || code === 48) return "fog";
  if (code === 3) return "cloudy";
  if (code === 1 || code === 2) return "partly";
  return "clear";
}

export function getSkyState(code: number, isDay: boolean, sunFraction = DEFAULT_SKY.sunFraction): SkyState {
  return { kind: getSkyKind(code), night: !isDay, sunFraction: Math.min(Math.max(sunFraction, 0), 1) };
}
