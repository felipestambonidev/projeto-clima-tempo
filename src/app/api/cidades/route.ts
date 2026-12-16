import { NextResponse } from "next/server";
import { searchCities, WeatherApiError } from "@/lib/weather";

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams.get("q") ?? "";

  if (q.trim().length < 2) {
    return NextResponse.json({ cities: [] });
  }

  try {
    const cities = await searchCities(q);
    return NextResponse.json({ cities });
  } catch (error) {
    const message =
      error instanceof WeatherApiError ? error.message : "Erro ao buscar cidades.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
