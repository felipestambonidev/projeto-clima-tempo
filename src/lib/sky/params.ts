import type { SkyKind, SkyState } from "@/lib/weather/sky";

export type Rgb = [number, number, number];

export interface SkyParams {
  top: Rgb;
  bottom: Rgb;
  lit: Rgb;
  shade: Rgb;
  cover: number;
  softness: number;
  sun: number;
  moon: number;
  stars: number;
  rain: number;
  snow: number;
  fog: number;
  storm: number;
  speed: number;
  sunX: number;
  sunY: number;
}

type Palette = Pick<
  SkyParams,
  "top" | "bottom" | "lit" | "shade" | "cover" | "softness" | "sun" | "rain" | "snow" | "fog" | "storm" | "speed"
>;

const rgb = (hex: string): Rgb => [
  parseInt(hex.slice(1, 3), 16) / 255,
  parseInt(hex.slice(3, 5), 16) / 255,
  parseInt(hex.slice(5, 7), 16) / 255,
];

function palette(
  top: string,
  bottom: string,
  lit: string,
  shade: string,
  rest: Partial<Palette> & Pick<Palette, "cover">,
): Palette {
  return {
    top: rgb(top),
    bottom: rgb(bottom),
    lit: rgb(lit),
    shade: rgb(shade),
    softness: 0.26,
    sun: 0,
    rain: 0,
    snow: 0,
    fog: 0,
    storm: 0,
    speed: 1,
    ...rest,
  };
}

const DAY: Record<SkyKind, Palette> = {
  clear: palette("#1a55b5", "#5a97dc", "#ffffff", "#a9c4e6", { cover: 0.2, softness: 0.3, sun: 1 }),
  partly: palette("#2360ad", "#6f9dd6", "#ffffff", "#9db6d6", { cover: 0.5, sun: 0.8 }),
  cloudy: palette("#4d6685", "#8a9db3", "#e6ecf3", "#76889e", { cover: 0.86, sun: 0.12, speed: 0.8 }),
  fog: palette("#74848f", "#aeb9c1", "#dde3e8", "#9ba8b2", { cover: 0.9, softness: 0.5, fog: 0.7, speed: 0.4 }),
  drizzle: palette("#43596f", "#76899d", "#c8d2dd", "#566a80", { cover: 0.93, rain: 0.4, speed: 0.9 }),
  rain: palette("#2f4155", "#58697e", "#a3b1c1", "#3e5066", { cover: 0.97, rain: 0.75 }),
  "heavy-rain": palette("#1c2837", "#3d4c61", "#808ea1", "#2a374a", { cover: 1, rain: 1, speed: 1.2 }),
  storm: palette("#121826", "#2e394e", "#68768c", "#1b2437", { cover: 1, rain: 0.9, storm: 1, speed: 1.3 }),
  snow: palette("#667a94", "#b5c4d4", "#f0f4f9", "#98a9bd", { cover: 0.9, snow: 1, speed: 0.6 }),
};

const NIGHT_TOP = rgb("#040815");
const NIGHT_BOTTOM = rgb("#0f2147");
const NIGHT_LIT = rgb("#34456e");
const NIGHT_SHADE = rgb("#0e1731");

const mix = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

function toNight(day: Palette): Palette {
  return {
    ...day,
    top: mix(day.top, NIGHT_TOP, 0.8),
    bottom: mix(day.bottom, NIGHT_BOTTOM, 0.75),
    lit: mix(day.lit, NIGHT_LIT, 0.8),
    shade: mix(day.shade, NIGHT_SHADE, 0.7),
    sun: 0,
  };
}

export function skyParams({ kind, night, sunFraction }: SkyState): SkyParams {
  const base = night ? toNight(DAY[kind]) : DAY[kind];

  return {
    ...base,
    moon: night ? 1 : 0,
    stars: night ? 1 : 0,
    sunX: night ? 0.22 : 0.1 + 0.8 * sunFraction,
    sunY: night ? 0.86 : 0.8 + 0.16 * Math.sin(Math.PI * sunFraction),
  };
}

/** Versão sem chuva, neve e relâmpagos, para quem pediu menos movimento. */
export function calm(params: SkyParams): SkyParams {
  return { ...params, rain: 0, snow: 0, storm: 0 };
}

export function lerpParams(from: SkyParams, to: SkyParams, t: number): SkyParams {
  const result = { ...to } as Record<string, number | Rgb>;
  for (const key of Object.keys(to) as Array<keyof SkyParams>) {
    const a = from[key];
    const b = to[key];
    result[key] = Array.isArray(a)
      ? mix(a, b as Rgb, t)
      : (a as number) + ((b as number) - (a as number)) * t;
  }
  return result as unknown as SkyParams;
}

const css = ([r, g, b]: Rgb) => `rgb(${Math.round(r * 255)} ${Math.round(g * 255)} ${Math.round(b * 255)})`;

/** Fundo em CSS: aparece antes do WebGL carregar e nos aparelhos que não o usam. */
export function gradientCss(params: SkyParams): string {
  return `linear-gradient(to bottom, ${css(params.top)}, ${css(params.bottom)})`;
}
