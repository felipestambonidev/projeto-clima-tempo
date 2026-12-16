import type { UnitSystem, UserLocation } from "@/lib/weather/types";

/** Último lugar encontrado, guardado só neste aparelho (localStorage). */
const KEY = "clima:ultima-localizacao";
const CHANGE_EVENT = "clima:ultima-localizacao-mudou";

export interface StoredLocation {
  units: UnitSystem;
  data: UserLocation;
  approximate: boolean;
}

export function saveLastLocation(value: StoredLocation) {
  try {
    localStorage.setItem(KEY, JSON.stringify(value));
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    // armazenamento bloqueado: segue sem cache
  }
}

export function clearLastLocation() {
  try {
    localStorage.removeItem(KEY);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    // sem armazenamento, nada a limpar
  }
}

export function subscribeLastLocation(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(CHANGE_EVENT, callback);
  };
}

export function readLastLocationRaw(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function parseLastLocation(raw: string | null): StoredLocation | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as StoredLocation;
    return value?.data?.place ? value : null;
  } catch {
    return null;
  }
}
