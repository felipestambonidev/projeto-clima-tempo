export interface LatLon {
  latitude: number;
  longitude: number;
}

/** Retângulo que cobre o município de São Paulo, área monitorada pelo CGE. */
export const SAO_PAULO = {
  center: { latitude: -23.55, longitude: -46.633 },
  west: -46.83,
  south: -24.01,
  east: -46.36,
  north: -23.35,
} as const;

export function isInSaoPaulo({ latitude, longitude }: LatLon): boolean {
  return (
    latitude >= SAO_PAULO.south &&
    latitude <= SAO_PAULO.north &&
    longitude >= SAO_PAULO.west &&
    longitude <= SAO_PAULO.east
  );
}

// projeção plana em metros: suficiente para distâncias dentro de uma cidade
function toMeters(point: LatLon): [number, number] {
  return [
    point.longitude * 111_320 * Math.cos((SAO_PAULO.center.latitude * Math.PI) / 180),
    point.latitude * 110_574,
  ];
}

export function distance(a: LatLon, b: LatLon): number {
  const [ax, ay] = toMeters(a);
  const [bx, by] = toMeters(b);
  return Math.hypot(ax - bx, ay - by);
}

/** Menor distância, em metros, entre um ponto e um trajeto. */
export function distanceToPath(point: LatLon, path: [number, number][]): number {
  const [px, py] = toMeters(point);
  let best = Infinity;
  let previous: [number, number] | null = null;

  for (const [latitude, longitude] of path) {
    const current = toMeters({ latitude, longitude });
    if (previous) {
      const dx = current[0] - previous[0];
      const dy = current[1] - previous[1];
      const length = dx * dx + dy * dy;
      const t = length ? Math.max(0, Math.min(1, ((px - previous[0]) * dx + (py - previous[1]) * dy) / length)) : 0;
      best = Math.min(best, Math.hypot(px - previous[0] - t * dx, py - previous[1] - t * dy));
    }
    previous = current;
  }
  return best;
}
