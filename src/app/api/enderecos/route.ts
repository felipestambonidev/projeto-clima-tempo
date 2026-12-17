import { NextResponse } from "next/server";
import { searchPlaces } from "@/lib/geocoding";

export async function GET(request: Request) {
  const q = (new URL(request.url).searchParams.get("q") ?? "").trim().slice(0, 120);
  if (q.length < 3) return NextResponse.json({ places: [] });

  try {
    const found = await searchPlaces(q, 6);
    // o traçado da via não interessa ao campo de busca
    const places = found.map(({ name, detail, latitude, longitude }) => ({
      name,
      detail,
      latitude,
      longitude,
    }));
    return NextResponse.json({ places });
  } catch {
    return NextResponse.json({ error: "A busca de endereços não respondeu." }, { status: 502 });
  }
}
