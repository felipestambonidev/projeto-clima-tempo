// Preferência de avisos, guardada só neste aparelho.
const KEY = "clima:avisos";

export interface AlertPreferences {
  /** "push" avisa com o site fechado; "open", só enquanto ele estiver aberto. */
  mode: "push" | "open";
  /** Vazio significa todas as zonas. */
  zones: string[];
}

const listeners = new Set<() => void>();

export function subscribePreferences(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function readPreferences(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function parsePreferences(raw: string | null): AlertPreferences | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as AlertPreferences;
    return Array.isArray(value.zones) ? value : null;
  } catch {
    return null;
  }
}

export function savePreferences(value: AlertPreferences | null) {
  try {
    if (value) localStorage.setItem(KEY, JSON.stringify(value));
    else localStorage.removeItem(KEY);
  } catch {
    // sem armazenamento, a escolha vale só para esta visita
  }
  listeners.forEach((listener) => listener());
}
