import { NextResponse } from "next/server";
import { parseCoordinate, parseUnits } from "@/lib/units";
import {
  getSnapshots,
  lookupIp,
  reverseGeocode,
  WeatherApiError,
  type PlaceName,
  type UnitSystem,
  type UserLocation,
} from "@/lib/weather";

const FALLBACK_NAME: PlaceName = { name: "Sua localização" };

// Em rede local não há IP público: sem ele, o serviço usa o IP da própria chamada.
function clientIp(request: Request): string | undefined {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded || request.headers.get("x-real-ip")?.trim();
  if (!ip || !/^[0-9a-fA-F:.]+$/.test(ip)) return undefined;
  const isLocal = /^(127\.|10\.|192\.168\.|169\.254\.|::1$|fe80:|fc|fd)/i.test(ip);
  return isLocal ? undefined : ip;
}

async function buildResponse(
  latitude: number,
  longitude: number,
  units: UnitSystem,
  knownPlace?: PlaceName,
) {
  const [place, [snapshot]] = await Promise.all([
    knownPlace ?? reverseGeocode(latitude, longitude).catch(() => FALLBACK_NAME),
    getSnapshots([{ name: "", country: "", latitude, longitude }], units),
  ]);

  const body: UserLocation = {
    place: { ...place, latitude, longitude },
    temperature: snapshot.temperature,
    weatherCode: snapshot.weatherCode,
    isDay: snapshot.isDay,
  };
  return NextResponse.json(body);
}

// Aceita ?lat=&lon= ou ?ip=1. As coordenadas são arredondadas (~1 km) antes de qualquer consulta externa.
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const units = parseUnits(params.get("un") ?? undefined);
  const round = (n: number) => Math.round(n * 100) / 100;

  try {
    if (params.get("ip")) {
      const found = await lookupIp(clientIp(request));
      const { latitude, longitude, ...place } = found;
      return await buildResponse(round(latitude), round(longitude), units, place);
    }

    const lat = parseCoordinate(params.get("lat") ?? undefined, -90, 90);
    const lon = parseCoordinate(params.get("lon") ?? undefined, -180, 180);
    if (lat === null || lon === null) {
      return NextResponse.json({ error: "Coordenadas inválidas." }, { status: 400 });
    }
    return await buildResponse(round(lat), round(lon), units);
  } catch (error) {
    const message =
      error instanceof WeatherApiError ? error.message : "Erro ao consultar o clima.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
