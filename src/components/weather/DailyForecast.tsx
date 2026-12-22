import { Droplets } from "lucide-react";
import {
  formatShortDate,
  formatTemp,
  formatWeekday,
  getCondition,
  type DailyPoint,
} from "@/lib/weather";
import { WeatherIcon } from "./WeatherIcon";

const FIRST_DAYS = 7;

export function DailyForecast({ days }: { days: DailyPoint[] }) {
  const weekMin = Math.min(...days.map((d) => d.temperatureMin));
  const weekMax = Math.max(...days.map((d) => d.temperatureMax));
  const range = Math.max(weekMax - weekMin, 1);

  const row = (day: DailyPoint, i: number) => {
          const condition = getCondition(day.weatherCode, true);
          const left = ((day.temperatureMin - weekMin) / range) * 100;
          const width = ((day.temperatureMax - day.temperatureMin) / range) * 100;
          return (
            <li
              key={day.date}
              className="flex items-center gap-3 border-t border-white/10 py-3.5 first:border-t-0 sm:gap-5"
            >
              <div className="w-[4.5rem] shrink-0 sm:w-28">
                <p className="font-display text-base font-medium first-letter:uppercase">
                  {formatWeekday(day.date, i)}
                </p>
                <p className="text-xs text-white/70">{formatShortDate(day.date)}</p>
              </div>
              <WeatherIcon name={condition.icon} className="size-7 shrink-0" />
              <span className="sr-only">{condition.label}</span>
              <span className="hidden w-12 shrink-0 items-center gap-0.5 text-xs tabular-nums text-cyan-100/90 sm:flex">
                <Droplets className="size-3" aria-hidden="true" />
                {day.precipitationProbability}%
              </span>
              <span className="w-9 shrink-0 text-right text-sm tabular-nums text-white/75">
                {formatTemp(day.temperatureMin)}
              </span>
              <div className="relative h-2 flex-1 rounded-full bg-white/15" aria-hidden="true">
                <div
                  data-grow
                  className="absolute h-full rounded-full bg-gradient-to-r from-cyan-200 to-amber-200"
                  style={{ left: `${left}%`, width: `${Math.max(width, 8)}%` }}
                />
              </div>
              <span className="w-9 shrink-0 text-sm font-semibold tabular-nums">
                {formatTemp(day.temperatureMax)}
              </span>
            </li>
          );
  };

  return (
    <section data-reveal aria-labelledby="proximos-dias" className="glass rounded-[2rem] p-5 sm:p-7">
      <h2 id="proximos-dias" className="text-xs font-semibold uppercase tracking-[0.16em] text-white/70">
        Próximos dias
      </h2>
      <ul className="mt-3">{days.slice(0, FIRST_DAYS).map(row)}</ul>
      {days.length > FIRST_DAYS && (
        <details className="group">
          <summary className="min-h-11 cursor-pointer border-t border-white/10 pt-3 text-sm font-medium">
            Ver até {days.length} dias
          </summary>
          <p className="pt-2 text-xs text-white/65">Depois de 7 dias a previsão erra bem mais.</p>
          <ul>{days.slice(FIRST_DAYS).map((day, i) => row(day, i + FIRST_DAYS))}</ul>
        </details>
      )}
    </section>
  );
}
