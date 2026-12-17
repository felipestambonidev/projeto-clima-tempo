import { distance, distanceToPath, type LatLon } from "../geo";
import type { LocatedFloodPoint } from "../floods/types";
import type { Route } from "./valhalla";

/** Distância, em metros, a partir da qual o trajeto passa pelo ponto alagado. */
const NEAR_METERS = 120;
/** Metade do lado do quadrado bloqueado em volta de cada ponto. */
const BLOCK_METERS = 90;
// o servidor limita a soma dos perímetros a 10 km
const MAX_BLOCKS = 12;

export interface DetourResult {
  direct: Route;
  /** Null quando o caminho direto está sem registros ou quando não há desvio possível. */
  detour: Route | null;
  /** Pontos intransitáveis no caminho direto. */
  blocked: LocatedFloodPoint[];
  /** Pontos com água, mas transitáveis, no caminho recomendado. */
  caution: LocatedFloodPoint[];
  /** Pontos intransitáveis que continuam no caminho recomendado. */
  unavoidable: LocatedFloodPoint[];
}

type Router = (from: LatLon, to: LatLon, avoid?: [number, number][][]) => Promise<Route>;

function square({ latitude, longitude }: LatLon): [number, number][] {
  const dLat = BLOCK_METERS / 110_574;
  const dLon = BLOCK_METERS / (111_320 * Math.cos((latitude * Math.PI) / 180));
  return [
    [longitude - dLon, latitude - dLat],
    [longitude + dLon, latitude - dLat],
    [longitude + dLon, latitude + dLat],
    [longitude - dLon, latitude + dLat],
    [longitude - dLon, latitude - dLat],
  ];
}

function onPath(points: LocatedFloodPoint[], route: Route): LocatedFloodPoint[] {
  return points.filter((p) => p.position && distanceToPath(p.position, route.path) <= NEAR_METERS);
}

export async function planDetour(
  from: LatLon,
  to: LatLon,
  points: LocatedFloodPoint[],
  router: Router,
): Promise<DetourResult> {
  const closed = points.filter((p) => !p.passable);
  const wet = points.filter((p) => p.passable);

  const direct = await router(from, to);
  const blocked = onPath(closed, direct);

  let detour: Route | null = null;
  if (blocked.length) {
    // um bloqueio em cima da origem ou do destino impediria qualquer rota
    const canBlock = (p: LocatedFloodPoint) =>
      p.position !== null &&
      distance(p.position, from) > BLOCK_METERS * 1.5 &&
      distance(p.position, to) > BLOCK_METERS * 1.5;

    const avoid = new Map<string, LocatedFloodPoint>();
    let found = blocked;
    // o desvio pode cair em outro alagamento: bloqueia os novos e tenta de novo
    for (let attempt = 0; attempt < 3; attempt++) {
      const before = avoid.size;
      for (const p of found) {
        if (avoid.size < MAX_BLOCKS && canBlock(p)) avoid.set(`${p.position!.latitude},${p.position!.longitude}`, p);
      }
      if (avoid.size === before) break;

      try {
        detour = await router(from, to, [...avoid.values()].map((p) => square(p.position!)));
      } catch {
        detour = null;
        break;
      }
      found = onPath(closed, detour);
    }
  }

  const chosen = detour ?? direct;
  return {
    direct,
    detour,
    blocked,
    caution: onPath(wet, chosen),
    unavoidable: onPath(closed, chosen),
  };
}
