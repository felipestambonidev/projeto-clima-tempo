import { Droplets } from "lucide-react";
import {
  formatHour,
  formatTemp,
  getCondition,
  type HourlyPoint,
} from "@/lib/weather";
import { ScrollRow } from "@/components/ui/ScrollRow";
import { WeatherIcon } from "./WeatherIcon";

const COLUMN = 76; // largura de cada hora, em px
const CHART_HEIGHT = 64;
const PAD = 10;

export function HourlyForecast({ hours }: { hours: HourlyPoint[] }) {
  const temps = hours.map((h) => h.temperature);
  const min = Math.min(...temps);
  const max = Math.max(...temps);
  const span = Math.max(max - min, 1);
  const width = hours.length * COLUMN;

  const points = hours.map((hour, i) => ({
    x: i * COLUMN + COLUMN / 2,
    y: PAD + (1 - (hour.temperature - min) / span) * (CHART_HEIGHT - PAD * 2),
  }));
  const path = points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x} ${p.y.toFixed(1)}`).join(" ");

  return (
    <section
      data-reveal
      aria-labelledby="proximas-horas"
      className="glass rounded-[2rem] p-5 sm:p-7"
    >
      <ScrollRow
        title={
          <h2 id="proximas-horas" className="text-xs font-semibold uppercase tracking-[0.16em] text-white/70">
            Próximas 24 horas
          </h2>
        }
      >
        <div style={{ width }} className="relative">
          <div className="flex" aria-hidden="true">
            {hours.map((hour, i) => (
              <span
                key={hour.time}
                style={{ width: COLUMN }}
                className="text-center text-xs text-white/75"
              >
                {i === 0 ? "Agora" : formatHour(hour.time)}
              </span>
            ))}
          </div>

          <div className="mt-3 flex" aria-hidden="true">
            {hours.map((hour) => (
              <span key={hour.time} style={{ width: COLUMN }} className="flex justify-center">
                <WeatherIcon
                  name={getCondition(hour.weatherCode, hour.isDay).icon}
                  className="size-7"
                />
              </span>
            ))}
          </div>

          <div aria-hidden="true">
            <svg width={width} height={CHART_HEIGHT} className="block overflow-visible">
              <path
                d={path}
                data-draw
                pathLength={1}
                strokeDasharray={1}
                fill="none"
                stroke="rgb(255 255 255 / 0.85)"
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              {points.map((p, i) => (
                <circle
                  key={i}
                  cx={p.x}
                  cy={p.y}
                  r={i === 0 ? 5 : 3}
                  fill={i === 0 ? "#fde68a" : "#fff"}
                />
              ))}
            </svg>
          </div>

          <div className="flex" aria-hidden="true">
            {hours.map((hour) => (
              <span
                key={hour.time}
                style={{ width: COLUMN }}
                className="text-center text-base font-medium tabular-nums"
              >
                {formatTemp(hour.temperature)}
              </span>
            ))}
          </div>

          <div className="mt-1.5 flex" aria-hidden="true">
            {hours.map((hour) => (
              <span
                key={hour.time}
                style={{ width: COLUMN }}
                className="flex items-center justify-center gap-0.5 text-xs tabular-nums text-cyan-100/90"
              >
                <Droplets className="size-3" />
                {hour.precipitationProbability}%
              </span>
            ))}
          </div>
        </div>

        <p className="sr-only">
          {hours
            .map(
              (h, i) =>
                `${i === 0 ? "Agora" : formatHour(h.time)}: ${formatTemp(h.temperature)}, ${
                  getCondition(h.weatherCode, h.isDay).label
                }, ${h.precipitationProbability}% de chance de chuva.`,
            )
            .join(" ")}
        </p>
      </ScrollRow>
    </section>
  );
}
