import type { Route } from "./valhalla";

const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
const SAMPLES = 6;

export interface RouteRain {
  /** Quilômetro aproximado do trajeto. */
  kilometer: number;
  millimeters: number;
}

/** Chuva prevista em alguns pontos do caminho, na hora em que se deve passar por eles. */
export async function rainAlong(route: Route): Promise<RouteRain[]> {
  const shares = Array.from({ length: SAMPLES }, (_, i) => i / (SAMPLES - 1));
  const points = shares.map((share) => route.path[Math.round(share * (route.path.length - 1))]);

  const url = new URL(FORECAST_URL);
  url.search = new URLSearchParams({
    latitude: points.map((p) => p[0].toFixed(3)).join(","),
    longitude: points.map((p) => p[1].toFixed(3)).join(","),
    hourly: "precipitation",
    forecast_hours: "4",
    timezone: "America/Sao_Paulo",
  }).toString();

  const response = await fetch(url, { signal: AbortSignal.timeout(6000), cache: "no-store" });
  if (!response.ok) throw new Error(`Open-Meteo respondeu ${response.status}.`);
  const data = (await response.json()) as Array<{ hourly: { precipitation: Array<number | null> } }>;
  const minutesNow = new Date().getMinutes();

  return shares.map((share, i) => {
    const hour = Math.min(3, Math.floor((minutesNow + share * route.minutes) / 60));
    return {
      kilometer: share * route.kilometers,
      millimeters: data[i].hourly.precipitation[hour] ?? 0,
    };
  });
}
