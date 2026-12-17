import type { FloodRisk } from "./types";

// Estimativa a partir da chuva medida e prevista. Não é aviso oficial.
export function estimateRisk(
  recentRain: number,
  nextHours: number[],
  activePoints: number,
): FloodRisk {
  const comingRain = nextHours.reduce((sum, mm) => sum + mm, 0);
  const peakRain = Math.max(0, ...nextHours);

  let level: FloodRisk["level"] = "low";
  if (peakRain >= 20 || comingRain >= 40 || recentRain >= 40) level = "high";
  else if (activePoints > 0 || peakRain >= 7 || comingRain >= 20 || recentRain >= 20) level = "attention";

  return { level, recentRain, comingRain, peakRain };
}
