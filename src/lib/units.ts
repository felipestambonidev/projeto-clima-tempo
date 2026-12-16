import type { UnitSystem } from "@/lib/weather";

export function parseUnits(value: string | string[] | undefined): UnitSystem {
  return value === "imperial" ? "imperial" : "metric";
}

export function parseCoordinate(
  value: string | string[] | undefined,
  min: number,
  max: number,
): number | null {
  if (typeof value !== "string" || value.trim() === "") return null;
  const n = Number(value);
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
}

export function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}
