export const ZONES = ["Norte", "Sul", "Leste", "Oeste", "Centro", "Sudeste"] as const;

export interface FloodPoint {
  id: string;
  zone: string;
  district: string;
  street: string;
  reference: string;
  direction: string;
  passable: boolean;
  /** Sem horário de término registrado pelo CGE. */
  active: boolean;
  start: string;
  end: string | null;
}

export interface FloodReport {
  date: string;
  fetchedAt: string;
  points: FloodPoint[];
}

export type Precision = "reference" | "crossing" | "address";

export interface LocatedFloodPoint extends FloodPoint {
  position: { latitude: number; longitude: number; precision: Precision } | null;
}

export type RiskLevel = "low" | "attention" | "high";

export interface FloodRisk {
  level: RiskLevel;
  /** Milímetros nas últimas 3 horas. */
  recentRain: number;
  /** Milímetros previstos para as próximas 6 horas. */
  comingRain: number;
  /** Pico por hora nas próximas 6 horas. */
  peakRain: number;
}
