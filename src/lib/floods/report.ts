import { cacheLife } from "next/cache";
import { searchPlaces } from "../geocoding";
import { formatDate, todayInSaoPaulo } from "./date";
import { locatePoint, spotKey, type Position } from "./locate";
import { parseFloodPage } from "./parse";
import spots from "./spots.json";
import type { FloodPoint, FloodReport, LocatedFloodPoint } from "./types";

export const CGE_URL = "https://www.cgesp.org/v3/alagamentos.jsp";

const KNOWN_SPOTS = spots as unknown as Record<string, Position | null>;
/** Tempo máximo gasto, por pedido, com pontos que ainda não estão no dicionário. */
const LOOKUP_BUDGET_MS = 8000;

export async function getFloodReport(date: string): Promise<FloodReport> {
  "use cache";
  // curto de propósito: um aviso velho é pior do que nenhum
  cacheLife({ stale: 60, revalidate: 120, expire: 600 });

  const url = new URL(CGE_URL);
  url.search = new URLSearchParams({ dataBusca: formatDate(date), enviaBusca: "Buscar" }).toString();

  const response = await fetch(url, {
    headers: { "User-Agent": "ClimaMundo/1.0" },
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error(`O CGE respondeu com erro (${response.status}).`);

  return {
    date,
    fetchedAt: new Date().toISOString(),
    points: parseFloodPage(await response.text(), date),
  };
}

/** Hoje, só o que está em andamento. Em dias passados, tudo que foi registrado. */
export function relevantPoints(report: FloodReport): FloodPoint[] {
  return report.date === todayInSaoPaulo() ? report.points.filter((p) => p.active) : report.points;
}

export async function getLocatedPoints(report: FloodReport): Promise<LocatedFloodPoint[]> {
  // intransitáveis primeiro, para o prazo não cortar o que mais importa
  const points = [...relevantPoints(report)].sort((a, b) => Number(a.passable) - Number(b.passable));
  const deadline = Date.now() + LOOKUP_BUDGET_MS;
  const located: LocatedFloodPoint[] = [];

  for (const point of points) {
    let position = KNOWN_SPOTS[spotKey(point)];
    if (position === undefined && Date.now() < deadline) {
      position = await locatePoint(point, searchPlaces).catch(() => null);
    }
    located.push({ ...point, position: position ?? null });
  }
  return located;
}
