import { NextResponse } from "next/server";
import { parseCoordinate } from "@/lib/units";
import { getForecast } from "@/lib/weather";
import { getAirQuality } from "@/lib/weather/extras";
import { weatherAlerts } from "@/lib/weather/insights";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const latitude = parseCoordinate(params.get("lat") ?? undefined, -90, 90);
  const longitude = parseCoordinate(params.get("lon") ?? undefined, -180, 180);
  if (latitude === null || longitude === null) {
    return NextResponse.json({ error: "Coordenadas inválidas." }, { status: 400 });
  }

  try {
    const [forecast, air] = await Promise.all([
      getForecast(latitude, longitude),
      getAirQuality(latitude, longitude).catch(() => null),
    ]);
    return NextResponse.json({ alerts: weatherAlerts(forecast, air) });
  } catch {
    return NextResponse.json({ error: "Erro ao consultar o clima." }, { status: 502 });
  }
}
