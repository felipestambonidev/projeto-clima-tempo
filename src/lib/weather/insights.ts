import type { AirQuality, ModelDay } from "./extras";
import type { Forecast, UnitSystem } from "./types";

// Leituras feitas pelo app em cima dos números. Nada aqui é alerta oficial.

const toCelsius = (value: number, units: UnitSystem) => (units === "imperial" ? ((value - 32) * 5) / 9 : value);
const toMillimeters = (value: number, units: UnitSystem) => (units === "imperial" ? value * 25.4 : value);
const toKmh = (value: number, units: UnitSystem) => (units === "imperial" ? value * 1.609 : value);

const hourOf = (iso: string) => `${iso.slice(11, 13)}h`;

/** Responde "posso sair agora?" olhando as próximas 6 horas. */
export function rainSentence({ current, hourly, units }: Forecast): string {
  const next = hourly.slice(0, 6);
  const wet = next.map((h) => toMillimeters(h.precipitation, units) >= 0.2);

  if (toMillimeters(current.precipitation, units) > 0) {
    const stop = wet.indexOf(false, 1);
    return stop > 0
      ? `Está chovendo. Deve parar por volta das ${hourOf(next[stop].time)}.`
      : "Está chovendo e deve continuar pelas próximas 6 horas.";
  }

  const start = wet.indexOf(true);
  if (start === 0) return "Pode chover ainda nesta hora. Leve guarda-chuva.";
  if (start > 0) return `Dá para sair agora. A chuva deve começar por volta das ${hourOf(next[start].time)}.`;

  const chance = Math.max(0, ...next.map((h) => h.precipitationProbability));
  return chance >= 50
    ? `Sem chuva marcada, mas a chance chega a ${chance}% nas próximas 6 horas.`
    : "Dá para sair sem guarda-chuva: nada de chuva nas próximas 6 horas.";
}

export function compareWithYesterday(now: number, yesterday: number | null | undefined): string | null {
  if (yesterday === null || yesterday === undefined) return null;
  const difference = Math.round(now) - Math.round(yesterday);
  if (difference === 0) return "Mesma temperatura de ontem neste horário.";
  return `${Math.abs(difference)}° ${difference > 0 ? "mais quente" : "mais frio"} que ontem neste horário.`;
}

export interface WeatherAlert {
  id: "heat" | "cold" | "rain" | "wind" | "uv" | "air";
  severe: boolean;
  text: string;
}

export function weatherAlerts(forecast: Forecast, air: AirQuality | null): WeatherAlert[] {
  const { daily, hourly, units } = forecast;
  const today = daily[0];
  const max = toCelsius(today.temperatureMax, units);
  const min = toCelsius(today.temperatureMin, units);
  const peakRain = Math.max(0, ...hourly.slice(0, 12).map((h) => toMillimeters(h.precipitation, units)));
  const dayRain = toMillimeters(today.precipitationSum, units);
  const gusts = toKmh(forecast.current.windGusts, units);
  const alerts: WeatherAlert[] = [];

  if (peakRain >= 10 || dayRain >= 50) {
    alerts.push({
      id: "rain",
      severe: peakRain >= 20 || dayRain >= 50,
      text: "Chuva forte no caminho do dia. Evite áreas que alagam.",
    });
  }
  if (max >= 32) {
    alerts.push({
      id: "heat",
      severe: max >= 35,
      text: `Calor de até ${Math.round(today.temperatureMax)}°. Beba água e evite sol entre 10h e 16h.`,
    });
  }
  if (min <= 8) {
    alerts.push({ id: "cold", severe: min <= 3, text: `Frio de até ${Math.round(today.temperatureMin)}°.` });
  }
  if (gusts >= 60) alerts.push({ id: "wind", severe: gusts >= 90, text: "Rajadas de vento fortes agora." });
  if (today.uvIndexMax >= 8) {
    alerts.push({ id: "uv", severe: false, text: `Índice UV de até ${Math.round(today.uvIndexMax)} hoje. Use protetor.` });
  }
  if (air && air.index > 100) {
    alerts.push({ id: "air", severe: air.index > 150, text: "Ar ruim agora. Evite exercício ao ar livre." });
  }
  return alerts;
}

export type Confidence = "high" | "medium" | "low";

/** Quanto os modelos concordam sobre o dia. Null se menos de dois cobrem o lugar. */
export function agreement({ models }: ModelDay, units: UnitSystem): Confidence | null {
  if (models.length < 2) return null;
  const maxes = models.map((m) => toCelsius(m.max, units));
  const rains = models.map((m) => toMillimeters(m.rain, units));
  const temperatureSpread = Math.max(...maxes) - Math.min(...maxes);
  const rainSpread = Math.max(...rains) - Math.min(...rains);

  // um modelo quase seco e outro com chuva de verdade é discordância, mesmo que a diferença seja pequena
  if (temperatureSpread > 4 || rainSpread > 15 || (Math.min(...rains) < 1 && Math.max(...rains) > 5)) return "low";
  return temperatureSpread > 2 || rainSpread > 5 ? "medium" : "high";
}

export function airLabel(index: number): string {
  if (index <= 50) return "Boa";
  if (index <= 100) return "Moderada";
  if (index <= 150) return "Ruim para grupos sensíveis";
  if (index <= 200) return "Ruim";
  return "Muito ruim";
}
