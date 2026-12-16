import type { UnitSystem } from "./types";

export const UNIT_LABELS: Record<
  UnitSystem,
  { temp: string; wind: string; precip: string; pressure: string }
> = {
  metric: { temp: "°C", wind: "km/h", precip: "mm", pressure: "hPa" },
  imperial: { temp: "°F", wind: "mph", precip: "in", pressure: "hPa" },
};

export function formatTemp(value: number): string {
  return `${Math.round(value)}°`;
}

export function formatNumber(value: number, digits = 0): string {
  return value.toLocaleString("pt-BR", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

// Os horários vêm no fuso do lugar, sem offset ("2026-12-09T14:00"): ler da string evita
// a conversão para o fuso do servidor que o `new Date()` faria.
export function formatHour(iso: string): string {
  return iso.slice(11, 16);
}

export function formatWeekday(isoDate: string, index: number): string {
  if (index === 0) return "Hoje";
  if (index === 1) return "Amanhã";
  const [y, m, d] = isoDate.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  const name = date.toLocaleDateString("pt-BR", { weekday: "long", timeZone: "UTC" });
  return name.replace("-feira", "");
}

export function formatShortDate(isoDate: string): string {
  const [, m, d] = isoDate.split("-");
  return `${d}/${m}`;
}

export function minutesOfDay(iso: string): number {
  const [h, m] = iso.slice(11, 16).split(":").map(Number);
  return h * 60 + m;
}

// < 0 antes do nascer do sol, > 1 depois do pôr do sol
export function daylightFraction(sunrise: string, sunset: string, now: string): number {
  const start = minutesOfDay(sunrise);
  return (minutesOfDay(now) - start) / (minutesOfDay(sunset) - start);
}

export function formatDuration(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = Math.round(totalMinutes % 60);
  return `${h}h${String(m).padStart(2, "0")}`;
}

const COMPASS = ["N", "NE", "L", "SE", "S", "SO", "O", "NO"];

export function windDirectionLabel(degrees: number): string {
  return COMPASS[Math.round(degrees / 45) % 8];
}

export function uvLabel(uv: number): string {
  if (uv < 3) return "Baixo";
  if (uv < 6) return "Moderado";
  if (uv < 8) return "Alto";
  if (uv < 11) return "Muito alto";
  return "Extremo";
}

export function describeLocation(parts: {
  name: string;
  region?: string;
  country?: string;
}): string {
  return [parts.name, parts.region, parts.country]
    .filter((part, i, arr) => part && arr.indexOf(part) === i)
    .join(", ");
}
