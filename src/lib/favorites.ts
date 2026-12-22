// Cidades favoritas e a opção de avisos sobre elas, guardadas só neste aparelho.
export interface Favorite {
  name: string;
  region?: string;
  country?: string;
  latitude: number;
  longitude: number;
}

export const MAX_FAVORITES = 8;
const KEY = "clima:favoritas";
const NOTIFY_KEY = "clima:avisar-favoritas";

const listeners = new Set<() => void>();

export function subscribeFavorites(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // sem armazenamento, não há o que guardar
  }
  listeners.forEach((listener) => listener());
}

export const readFavorites = () => read(KEY);
export const readNotify = () => read(NOTIFY_KEY) === "1";
export const saveNotify = (enabled: boolean) => write(NOTIFY_KEY, enabled ? "1" : null);

export function parseFavorites(raw: string | null): Favorite[] {
  if (!raw) return [];
  try {
    const value = JSON.parse(raw) as Favorite[];
    return Array.isArray(value)
      ? value.filter((f) => typeof f?.name === "string" && Number.isFinite(f.latitude) && Number.isFinite(f.longitude))
      : [];
  } catch {
    return [];
  }
}

export const isSamePlace = (a: Favorite, b: Favorite) =>
  Math.abs(a.latitude - b.latitude) < 0.01 && Math.abs(a.longitude - b.longitude) < 0.01;

export function toggleFavorite(place: Favorite) {
  const current = parseFavorites(readFavorites());
  const next = current.some((f) => isSamePlace(f, place))
    ? current.filter((f) => !isSamePlace(f, place))
    : [...current, place].slice(-MAX_FAVORITES);
  write(KEY, JSON.stringify(next));
}
