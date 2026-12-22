import { cacheLife } from "next/cache";
import type {
  City,
  CitySnapshot,
  FeaturedCity,
  Forecast,
  HourlyPoint,
  UnitSystem,
} from "./types";

// Todas as chamadas externas ficam neste arquivo. Dados: https://open-meteo.com
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";

// segundos: os dados valem 10 minutos e são renovados em segundo plano
const CACHE_PROFILE = { stale: 300, revalidate: 600, expire: 3600 } as const;

export class WeatherApiError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = "WeatherApiError";
  }
}

async function request<T>(url: URL, timeoutMs = 6000): Promise<T> {
  let response: Response;
  try {
    // evita esperar para sempre por um serviço travado
    response = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
  } catch {
    throw new WeatherApiError("Não foi possível conectar ao serviço de clima.");
  }
  if (!response.ok) {
    throw new WeatherApiError(
      `O serviço de clima respondeu com erro (${response.status}).`,
      response.status,
    );
  }
  return (await response.json()) as T;
}

function unitParams(units: UnitSystem): Record<string, string> {
  return units === "imperial"
    ? {
        temperature_unit: "fahrenheit",
        wind_speed_unit: "mph",
        precipitation_unit: "inch",
      }
    : {};
}

interface GeocodingResponse {
  results?: Array<{
    id: number;
    name: string;
    latitude: number;
    longitude: number;
    country?: string;
    country_code?: string;
    admin1?: string;
    timezone?: string;
  }>;
}

export async function searchCities(query: string, limit = 8): Promise<City[]> {
  "use cache";
  cacheLife(CACHE_PROFILE);

  const term = query.trim();
  if (term.length < 2) return [];

  const url = new URL(GEOCODING_URL);
  url.search = new URLSearchParams({
    name: term,
    count: String(limit),
    language: "pt",
    format: "json",
  }).toString();

  const data = await request<GeocodingResponse>(url);

  return (data.results ?? []).map((r) => ({
    id: r.id,
    name: r.name,
    country: r.country ?? "",
    countryCode: r.country_code ?? "",
    region: r.admin1,
    latitude: r.latitude,
    longitude: r.longitude,
    timezone: r.timezone ?? "auto",
  }));
}

const REVERSE_GEOCODING_URL = "https://api.bigdatacloud.net/data/reverse-geocode-client";

interface ReverseGeocodingResponse {
  city?: string;
  locality?: string;
  principalSubdivision?: string;
  countryName?: string;
}

export interface PlaceName {
  name: string;
  region?: string;
  country?: string;
}

// A Open-Meteo não faz geocodificação reversa; o nome vem da BigDataCloud.
export async function reverseGeocode(latitude: number, longitude: number): Promise<PlaceName> {
  "use cache";
  cacheLife({ stale: 3600, revalidate: 86400, expire: 604800 });

  const url = new URL(REVERSE_GEOCODING_URL);
  url.search = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    localityLanguage: "pt",
  }).toString();

  const data = await request<ReverseGeocodingResponse>(url, 2500);
  // `city` às vezes vem como "Região Metropolitana de X"; nesse caso o nome está em `locality`
  const cityIsRegion = /^(região|area metropolitana|área metropolitana|metropolitan|greater)\b/i.test(
    data.city ?? "",
  );
  const name =
    (cityIsRegion ? data.locality : data.city) ||
    data.locality ||
    data.city ||
    data.principalSubdivision ||
    "Sua localização";

  return {
    name,
    region:
      data.principalSubdivision && data.principalSubdivision !== name
        ? data.principalSubdivision
        : undefined,
    country: data.countryName || undefined,
  };
}

const IP_LOOKUP_URL = "https://ipwho.is";

interface IpLookupResponse {
  success: boolean;
  latitude?: number;
  longitude?: number;
  city?: string;
  region?: string;
  country?: string;
}

export interface IpPlace extends PlaceName {
  latitude: number;
  longitude: number;
}

// Sem `ip`, o serviço usa o IP de quem chama (caso do desenvolvimento local).
export async function lookupIp(ip?: string): Promise<IpPlace> {
  const url = new URL(`${IP_LOOKUP_URL}/${ip ?? ""}`);
  url.search = new URLSearchParams({
    fields: "success,latitude,longitude,city,region,country",
    lang: "pt-BR",
  }).toString();

  const data = await request<IpLookupResponse>(url, 3000);
  if (!data.success || data.latitude === undefined || data.longitude === undefined) {
    throw new WeatherApiError("Não foi possível localizar pelo IP.");
  }

  const city = data.city?.replace(/^(região|área|area) metropolitana d[eao]s?\s+/i, "");

  return {
    name: city || data.region || "Sua região",
    region: data.region && data.region !== data.city ? data.region : undefined,
    country: data.country || undefined,
    latitude: data.latitude,
    longitude: data.longitude,
  };
}

interface ForecastResponse {
  latitude: number;
  longitude: number;
  timezone: string;
  current: {
    time: string;
    temperature_2m: number;
    relative_humidity_2m: number;
    apparent_temperature: number;
    is_day: number;
    precipitation: number;
    weather_code: number;
    cloud_cover: number;
    pressure_msl: number;
    wind_speed_10m: number;
    wind_direction_10m: number;
    wind_gusts_10m: number;
  };
  hourly: {
    time: string[];
    temperature_2m: number[];
    precipitation_probability: number[];
    precipitation: number[];
    weather_code: number[];
    is_day: number[];
  };
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_sum: number[];
    precipitation_probability_max: number[];
    uv_index_max: number[];
    wind_speed_10m_max: number[];
    sunrise: string[];
    sunset: string[];
  };
}

export async function getForecast(
  latitude: number,
  longitude: number,
  units: UnitSystem = "metric",
): Promise<Forecast> {
  "use cache";
  cacheLife(CACHE_PROFILE);

  const url = new URL(FORECAST_URL);
  url.search = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: [
      "temperature_2m",
      "relative_humidity_2m",
      "apparent_temperature",
      "is_day",
      "precipitation",
      "weather_code",
      "cloud_cover",
      "pressure_msl",
      "wind_speed_10m",
      "wind_direction_10m",
      "wind_gusts_10m",
    ].join(","),
    hourly: [
      "temperature_2m",
      "precipitation_probability",
      "precipitation",
      "weather_code",
      "is_day",
    ].join(","),
    daily: [
      "weather_code",
      "temperature_2m_max",
      "temperature_2m_min",
      "precipitation_sum",
      "precipitation_probability_max",
      "uv_index_max",
      "wind_speed_10m_max",
      "sunrise",
      "sunset",
    ].join(","),
    timezone: "auto",
    forecast_days: "15",
    ...unitParams(units),
  }).toString();

  const d = await request<ForecastResponse>(url);

  // próximas 24 h a partir da hora local; as strings ISO sem offset se comparam direto
  const currentHour = d.current.time.slice(0, 13);
  const start = Math.max(
    0,
    d.hourly.time.findIndex((t) => t.slice(0, 13) >= currentHour),
  );

  const hourly: HourlyPoint[] = d.hourly.time
    .slice(start, start + 24)
    .map((time, i) => ({
      time,
      temperature: d.hourly.temperature_2m[start + i],
      precipitationProbability: d.hourly.precipitation_probability[start + i] ?? 0,
      precipitation: d.hourly.precipitation[start + i] ?? 0,
      weatherCode: d.hourly.weather_code[start + i],
      isDay: d.hourly.is_day[start + i] === 1,
    }));

  return {
    latitude: d.latitude,
    longitude: d.longitude,
    timezone: d.timezone,
    units,
    current: {
      time: d.current.time,
      temperature: d.current.temperature_2m,
      apparentTemperature: d.current.apparent_temperature,
      humidity: d.current.relative_humidity_2m,
      precipitation: d.current.precipitation,
      weatherCode: d.current.weather_code,
      isDay: d.current.is_day === 1,
      cloudCover: d.current.cloud_cover,
      pressure: d.current.pressure_msl,
      windSpeed: d.current.wind_speed_10m,
      windDirection: d.current.wind_direction_10m,
      windGusts: d.current.wind_gusts_10m,
    },
    hourly,
    daily: d.daily.time.map((date, i) => ({
      date,
      weatherCode: d.daily.weather_code[i],
      temperatureMax: d.daily.temperature_2m_max[i],
      temperatureMin: d.daily.temperature_2m_min[i],
      precipitationSum: d.daily.precipitation_sum[i],
      precipitationProbability: d.daily.precipitation_probability_max[i] ?? 0,
      uvIndexMax: d.daily.uv_index_max[i] ?? 0,
      windSpeedMax: d.daily.wind_speed_10m_max[i],
      sunrise: d.daily.sunrise[i],
      sunset: d.daily.sunset[i],
    })),
  };
}

export interface RainOutlook {
  /** Milímetros somados nas últimas 3 horas. */
  recent: number;
  /** Milímetros previstos hora a hora nas próximas 6 horas. */
  nextHours: number[];
  weatherCode: number;
  isDay: boolean;
}

export async function getRainOutlook(latitude: number, longitude: number): Promise<RainOutlook> {
  "use cache";
  cacheLife(CACHE_PROFILE);

  const url = new URL(FORECAST_URL);
  url.search = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: "weather_code,is_day",
    hourly: "precipitation",
    past_hours: "3",
    forecast_hours: "6",
    timezone: "auto",
  }).toString();

  const data = await request<{
    current: { weather_code: number; is_day: number };
    hourly: { precipitation: Array<number | null> };
  }>(url);

  const rain = data.hourly.precipitation.map((mm) => mm ?? 0);
  return {
    recent: rain.slice(0, 3).reduce((sum, mm) => sum + mm, 0),
    nextHours: rain.slice(3, 9),
    weatherCode: data.current.weather_code,
    isDay: data.current.is_day === 1,
  };
}

interface CurrentOnlyResponse {
  current: { temperature_2m: number; weather_code: number; is_day: number };
}

export async function getSnapshots(
  cities: FeaturedCity[],
  units: UnitSystem = "metric",
): Promise<CitySnapshot[]> {
  "use cache";
  cacheLife(CACHE_PROFILE);

  const url = new URL(FORECAST_URL);
  url.search = new URLSearchParams({
    latitude: cities.map((c) => c.latitude).join(","),
    longitude: cities.map((c) => c.longitude).join(","),
    current: "temperature_2m,weather_code,is_day",
    timezone: "auto",
    ...unitParams(units),
  }).toString();

  const data = await request<CurrentOnlyResponse | CurrentOnlyResponse[]>(url);
  // uma coordenada devolve objeto; várias, lista
  const list = Array.isArray(data) ? data : [data];

  return cities.map((city, i) => ({
    city,
    temperature: list[i].current.temperature_2m,
    weatherCode: list[i].current.weather_code,
    isDay: list[i].current.is_day === 1,
  }));
}
