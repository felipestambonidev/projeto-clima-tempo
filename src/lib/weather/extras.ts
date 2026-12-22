import { cacheLife } from "next/cache";
import type { UnitSystem } from "./types";

// Consultas complementares da Open-Meteo: qualidade do ar, modelos e rodadas anteriores.
const AIR_URL = "https://air-quality-api.open-meteo.com/v1/air-quality";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
const PREVIOUS_RUNS_URL = "https://previous-runs-api.open-meteo.com/v1/forecast";

async function getJson<T>(base: string, params: Record<string, string>): Promise<T> {
  const url = new URL(base);
  url.search = new URLSearchParams(params).toString();
  const response = await fetch(url, { signal: AbortSignal.timeout(7000) });
  if (!response.ok) throw new Error(`Open-Meteo respondeu ${response.status}.`);
  return (await response.json()) as T;
}

const coords = (latitude: number, longitude: number) => ({
  latitude: String(latitude),
  longitude: String(longitude),
  timezone: "auto",
});

const unitParams = (units: UnitSystem): Record<string, string> =>
  units === "imperial" ? { temperature_unit: "fahrenheit", precipitation_unit: "inch" } : {};

export interface AirQuality {
  /** Índice dos EUA (US AQI). */
  index: number;
  pm25: number;
  pm10: number;
  ozone: number;
}

export async function getAirQuality(latitude: number, longitude: number): Promise<AirQuality | null> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 1800, expire: 3600 });

  const { current } = await getJson<{
    current: { us_aqi: number | null; pm2_5: number; pm10: number; ozone: number };
  }>(AIR_URL, { ...coords(latitude, longitude), current: "us_aqi,pm2_5,pm10,ozone" });

  if (current.us_aqi === null) return null;
  return { index: current.us_aqi, pm25: current.pm2_5, pm10: current.pm10, ozone: current.ozone };
}

export const MODELS = [
  { id: "ecmwf_ifs025", name: "ECMWF (Europa)" },
  { id: "gfs_seamless", name: "GFS (EUA)" },
  { id: "icon_seamless", name: "ICON (Alemanha)" },
] as const;

export interface ModelDay {
  date: string;
  models: Array<{ name: string; max: number; rain: number }>;
}

export async function getModelDays(
  latitude: number,
  longitude: number,
  units: UnitSystem,
): Promise<ModelDay[]> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 1800, expire: 3600 });

  const { daily } = await getJson<{ daily: Record<string, Array<number | string | null>> }>(FORECAST_URL, {
    ...coords(latitude, longitude),
    ...unitParams(units),
    daily: "temperature_2m_max,precipitation_sum",
    forecast_days: "3",
    models: MODELS.map((m) => m.id).join(","),
  });

  return (daily.time as string[]).map((date, i) => ({
    date,
    models: MODELS.flatMap(({ id, name }) => {
      const max = daily[`temperature_2m_max_${id}`]?.[i];
      const rain = daily[`precipitation_sum_${id}`]?.[i];
      // nem todo modelo cobre todos os lugares
      return typeof max === "number" && typeof rain === "number" ? [{ name, max, rain }] : [];
    }),
  }));
}

export interface Yesterday {
  /** Temperatura de ontem, hora a hora. */
  temperatures: Array<number | null>;
  forecastMax: number;
  recordedMax: number;
  forecastRain: number;
  recordedRain: number;
}

export async function getYesterday(
  latitude: number,
  longitude: number,
  units: UnitSystem,
): Promise<Yesterday | null> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 3600, expire: 7200 });

  const { hourly } = await getJson<{ hourly: Record<string, Array<number | null>> }>(PREVIOUS_RUNS_URL, {
    ...coords(latitude, longitude),
    ...unitParams(units),
    hourly: "temperature_2m,temperature_2m_previous_day1,precipitation,precipitation_previous_day1",
    past_days: "1",
    forecast_days: "1",
  });

  const day = (key: string) => (hourly[key] ?? []).slice(0, 24);
  const numbers = (key: string) => day(key).filter((v): v is number => v !== null);
  const series = [
    "temperature_2m",
    "temperature_2m_previous_day1",
    "precipitation",
    "precipitation_previous_day1",
  ].map(numbers);
  if (series.some((values) => values.length < 20)) return null;
  const [recorded, forecast, recordedRain, forecastRain] = series;
  const sum = (values: number[]) => values.reduce((total, v) => total + v, 0);

  return {
    temperatures: day("temperature_2m"),
    forecastMax: Math.max(...forecast),
    recordedMax: Math.max(...recorded),
    forecastRain: sum(forecastRain),
    recordedRain: sum(recordedRain),
  };
}
