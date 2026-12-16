import { DEFAULT_SKY, type SkyState } from "@/lib/weather/sky";

// O fundo mora no layout; cada página só avisa qual céu mostrar.
let current: SkyState = DEFAULT_SKY;
const listeners = new Set<() => void>();

export const skyStore = {
  get: (): SkyState => current,
  getServerSnapshot: (): SkyState => DEFAULT_SKY,

  set(next: SkyState) {
    const same =
      next.kind === current.kind &&
      next.night === current.night &&
      Math.abs(next.sunFraction - current.sunFraction) < 0.005;
    if (same) return;
    current = next;
    listeners.forEach((listener) => listener());
  },

  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
