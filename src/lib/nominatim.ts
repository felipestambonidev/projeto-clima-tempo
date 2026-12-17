import { SAO_PAULO } from "./geo";

// Nominatim (OpenStreetMap): sem chave, no máximo uma consulta por segundo e sem autocompletar.
// https://operations.osmfoundation.org/policies/nominatim/
const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";
const INTERVAL_MS = 1100;

export interface Place {
  name: string;
  detail: string;
  latitude: number;
  longitude: number;
  /** Traçado da via como [lat, lon], quando o resultado é uma linha. */
  path: [number, number][];
}

interface NominatimResult {
  name?: string;
  display_name: string;
  lat: string;
  lon: string;
  geojson?: { type: string; coordinates: unknown };
}

let queue: Promise<unknown> = Promise.resolve();

function throttled<T>(task: () => Promise<T>): Promise<T> {
  const result = queue.then(task);
  queue = result.catch(() => {}).then(() => new Promise((done) => setTimeout(done, INTERVAL_MS)));
  return result;
}

function toPath(geojson: NominatimResult["geojson"]): [number, number][] {
  if (geojson?.type !== "LineString") return [];
  return (geojson.coordinates as [number, number][]).map(([lon, lat]) => [lat, lon]);
}

export async function queryNominatim(query: string, limit: number): Promise<Place[]> {
  const url = new URL(NOMINATIM_URL);
  url.search = new URLSearchParams({
    q: query,
    format: "jsonv2",
    limit: String(limit),
    viewbox: [SAO_PAULO.west, SAO_PAULO.north, SAO_PAULO.east, SAO_PAULO.south].join(","),
    bounded: "1",
    dedupe: "0",
    polygon_geojson: "1",
    "accept-language": "pt-BR",
  }).toString();

  const data = await throttled(async () => {
    const response = await fetch(url, {
      headers: { "User-Agent": "ClimaMundo/1.0" },
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error(`Busca de endereços indisponível (${response.status}).`);
    return (await response.json()) as NominatimResult[];
  });

  return data.map((r) => {
    const parts = r.display_name.split(", ");
    const name = r.name || parts[0];
    return {
      name,
      detail: parts.slice(r.name ? 1 : 0, 4).join(", "),
      latitude: Number(r.lat),
      longitude: Number(r.lon),
      path: toPath(r.geojson),
    };
  });
}
