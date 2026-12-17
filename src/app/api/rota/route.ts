import { NextResponse } from "next/server";
import { parseReportDate } from "@/lib/floods/date";
import { getFloodReport, getLocatedPoints } from "@/lib/floods/report";
import { isInSaoPaulo, type LatLon } from "@/lib/geo";
import { planDetour } from "@/lib/routing/detour";
import { findRoute, NoRouteError } from "@/lib/routing/valhalla";
import { parseCoordinate } from "@/lib/units";

function readPoint(value: string | null): LatLon | null {
  const [lat, lon] = (value ?? "").split(",");
  const latitude = parseCoordinate(lat, -90, 90);
  const longitude = parseCoordinate(lon, -180, 180);
  if (latitude === null || longitude === null) return null;
  return isInSaoPaulo({ latitude, longitude }) ? { latitude, longitude } : null;
}

// ?de=lat,lon&para=lat,lon[&data=AAAA-MM-DD]
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const from = readPoint(params.get("de"));
  const to = readPoint(params.get("para"));
  if (!from || !to) {
    return NextResponse.json(
      { error: "A rota só funciona com partida e chegada na cidade de São Paulo." },
      { status: 400 },
    );
  }

  let points;
  try {
    const date = parseReportDate(params.get("data") ?? undefined);
    points = await getLocatedPoints(await getFloodReport(date));
  } catch {
    return NextResponse.json(
      { error: "Sem resposta do CGE agora, então não dá para conferir os alagamentos no caminho." },
      { status: 502 },
    );
  }

  try {
    const result = await planDetour(from, to, points, findRoute);
    const unplaced = points.filter((p) => !p.passable && !p.position).length;
    return NextResponse.json({ ...result, unplaced });
  } catch (error) {
    const message =
      error instanceof NoRouteError ? error.message : "O serviço de rotas não respondeu. Tente de novo.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
