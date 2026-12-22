import { NextResponse } from "next/server";
import { MAX_FAVORITES } from "@/lib/favorites";
import { parseCoordinate } from "@/lib/units";
import { getSnapshots } from "@/lib/weather";

// ?c=lat,lon;lat,lon
export async function GET(request: Request) {
  const list = (new URL(request.url).searchParams.get("c") ?? "").split(";").slice(0, MAX_FAVORITES);
  const cities = list.map((pair) => {
    const [lat, lon] = pair.split(",");
    return {
      name: "",
      country: "",
      latitude: parseCoordinate(lat, -90, 90),
      longitude: parseCoordinate(lon, -180, 180),
    };
  });
  if (cities.some((c) => c.latitude === null || c.longitude === null)) {
    return NextResponse.json({ error: "Coordenadas inválidas." }, { status: 400 });
  }

  try {
    const snapshots = await getSnapshots(cities as Parameters<typeof getSnapshots>[0]);
    return NextResponse.json({
      cities: snapshots.map(({ temperature, weatherCode, isDay }) => ({ temperature, weatherCode, isDay })),
    });
  } catch {
    return NextResponse.json({ error: "Erro ao consultar o clima." }, { status: 502 });
  }
}
