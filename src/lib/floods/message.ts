import { readableName } from "./names";
import type { FloodPoint } from "./types";

/** Os pontos que justificam um aviso: em andamento, intransitáveis e nas zonas escolhidas. */
export function pointsToNotify(points: FloodPoint[], zones: string[]): FloodPoint[] {
  return points.filter(
    (p) => p.active && !p.passable && (zones.length === 0 || zones.includes(p.zone)),
  );
}

export function describeAlert(points: FloodPoint[]): { title: string; body: string } {
  const [first] = points;
  const place = `${readableName(first.street)} (${first.district})`;
  return {
    title:
      points.length === 1
        ? "Alagamento intransitável"
        : `${points.length} novos alagamentos intransitáveis`,
    body:
      points.length === 1
        ? `${place}, desde ${first.start}.`
        : `${place} e mais ${points.length - 1}. Veja o mapa antes de sair.`,
  };
}
