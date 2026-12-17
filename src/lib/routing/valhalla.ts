import type { LatLon } from "../geo";

// Rotas sobre o OpenStreetMap, no servidor público da FOSSGIS (sem chave, uso moderado).
const VALHALLA_URL = "https://valhalla1.openstreetmap.de/route";

export interface Route {
  /** [lat, lon] */
  path: [number, number][];
  kilometers: number;
  minutes: number;
}

export class NoRouteError extends Error {}

/** Polyline do Google com 6 casas decimais, o formato do Valhalla. */
function decodeShape(encoded: string): [number, number][] {
  const path: [number, number][] = [];
  let index = 0;
  let latitude = 0;
  let longitude = 0;

  const next = () => {
    let shift = 0;
    let value = 0;
    let byte: number;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      value |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    return value & 1 ? ~(value >> 1) : value >> 1;
  };

  while (index < encoded.length) {
    latitude += next();
    longitude += next();
    path.push([latitude / 1e6, longitude / 1e6]);
  }
  return path;
}

export async function findRoute(
  from: LatLon,
  to: LatLon,
  avoid: [number, number][][] = [],
): Promise<Route> {
  const response = await fetch(VALHALLA_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", "User-Agent": "ClimaMundo/1.0" },
    body: JSON.stringify({
      locations: [from, to].map((p) => ({ lat: p.latitude, lon: p.longitude })),
      costing: "auto",
      units: "kilometers",
      ...(avoid.length ? { exclude_polygons: avoid } : {}),
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });

  if (response.status === 400) throw new NoRouteError("Não há caminho entre os dois pontos.");
  if (!response.ok) throw new Error(`Serviço de rotas indisponível (${response.status}).`);

  const { trip } = (await response.json()) as {
    trip: { legs: Array<{ shape: string }>; summary: { length: number; time: number } };
  };

  return {
    path: trip.legs.flatMap((leg) => decodeShape(leg.shape)),
    kilometers: trip.summary.length,
    minutes: trip.summary.time / 60,
  };
}
