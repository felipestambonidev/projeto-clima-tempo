import type { UnitSystem } from "@/lib/weather";

interface PlaceLink {
  latitude: number;
  longitude: number;
  name: string;
  region?: string;
  country?: string;
}

export function placeHref(place: PlaceLink, units: UnitSystem = "metric"): string {
  const params = new URLSearchParams({
    lat: place.latitude.toFixed(4),
    lon: place.longitude.toFixed(4),
    nome: place.name,
  });
  if (place.region) params.set("regiao", place.region);
  if (place.country) params.set("pais", place.country);
  if (units === "imperial") params.set("un", "imperial");
  return `/clima?${params.toString()}`;
}
