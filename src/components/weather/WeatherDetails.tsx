import { Droplets, Gauge, Sun, Sunrise, Wind, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import {
  formatNumber,
  UNIT_LABELS,
  uvLabel,
  windDirectionLabel,
  type Forecast,
} from "@/lib/weather";
import { SunArc } from "./SunArc";
import { WindCompass } from "./WindCompass";

function Tile({
  icon: Icon,
  label,
  className = "",
  children,
}: {
  icon: LucideIcon;
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div data-reveal className={`glass rounded-[1.75rem] p-5 sm:p-6 ${className}`}>
      <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-white/70">
        <Icon className="size-4" aria-hidden="true" />
        {label}
      </p>
      <div className="mt-4">{children}</div>
    </div>
  );
}

function Value({ children }: { children: ReactNode }) {
  return <p className="font-display text-3xl font-medium tabular-nums sm:text-4xl">{children}</p>;
}

function Meter({ percent }: { percent: number }) {
  return (
    <div className="mt-4 h-2 rounded-full bg-white/15" aria-hidden="true">
      <div
        data-grow
        className="h-full rounded-full bg-gradient-to-r from-cyan-200 to-white"
        style={{ width: `${Math.min(Math.max(percent, 0), 100)}%` }}
      />
    </div>
  );
}

export function WeatherDetails({ forecast }: { forecast: Forecast }) {
  const { current, daily, units } = forecast;
  const labels = UNIT_LABELS[units];
  const today = daily[0];
  const uvPercent = Math.min(today.uvIndexMax / 11, 1) * 100;

  return (
    <section aria-labelledby="detalhes" className="grid grid-cols-2 gap-4 lg:grid-cols-12">
      <h2 id="detalhes" className="sr-only">
        Detalhes de agora
      </h2>

      <Tile icon={Wind} label="Vento" className="col-span-2 lg:col-span-5">
        <div className="flex items-center gap-5">
          <WindCompass from={current.windDirection} />
          <div>
            <Value>
              {formatNumber(current.windSpeed)}{" "}
              <span className="text-lg font-normal text-white/75">{labels.wind}</span>
            </Value>
            <p className="mt-1 text-sm text-white/80">
              Vindo de {windDirectionLabel(current.windDirection)}
            </p>
            <p className="text-sm text-white/80">
              Rajadas de {formatNumber(current.windGusts)} {labels.wind}
            </p>
          </div>
        </div>
      </Tile>

      <Tile icon={Droplets} label="Umidade" className="lg:col-span-3">
        <Value>{current.humidity}%</Value>
        <Meter percent={current.humidity} />
        <p className="mt-3 text-sm text-white/80">
          Nuvens cobrem {current.cloudCover}% do céu
        </p>
      </Tile>

      <Tile icon={Sun} label="Índice UV" className="lg:col-span-4">
        <Value>{formatNumber(today.uvIndexMax, 1)}</Value>
        <div className="relative mt-4 h-2 rounded-full bg-gradient-to-r from-emerald-300 via-yellow-300 via-55% to-fuchsia-400" aria-hidden="true">
          <span
            className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-slate-900/80 shadow-lg"
            style={{ left: `${uvPercent}%` }}
          />
        </div>
        <p className="mt-3 text-sm text-white/80">{uvLabel(today.uvIndexMax)}, pico de hoje</p>
      </Tile>

      <Tile icon={Sunrise} label="Sol" className="col-span-2 lg:col-span-5">
        <SunArc sunrise={today.sunrise} sunset={today.sunset} now={current.time} />
      </Tile>

      <Tile icon={Gauge} label="Pressão" className="lg:col-span-3">
        <Value>{formatNumber(current.pressure)}</Value>
        <p className="mt-1 text-sm text-white/80">{labels.pressure}, ao nível do mar</p>
      </Tile>

      <Tile icon={Droplets} label="Chuva hoje" className="lg:col-span-4">
        <Value>
          {formatNumber(today.precipitationSum, 1)}{" "}
          <span className="text-lg font-normal text-white/75">{labels.precip}</span>
        </Value>
        <Meter percent={today.precipitationProbability} />
        <p className="mt-3 text-sm text-white/80">
          {today.precipitationProbability}% de chance
          {current.precipitation > 0
            ? `, chovendo agora (${formatNumber(current.precipitation, 1)} ${labels.precip})`
            : ""}
        </p>
      </Tile>
    </section>
  );
}
