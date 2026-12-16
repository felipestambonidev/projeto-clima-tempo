import Link from "next/link";
import { Reveal } from "@/components/motion/Reveal";
import { placeHref } from "@/lib/routes";
import {
  formatTemp,
  getCondition,
  type CitySnapshot,
  type UnitSystem,
} from "@/lib/weather";
import { WeatherIcon } from "./WeatherIcon";

interface FeaturedCitiesProps {
  snapshots: CitySnapshot[];
  units: UnitSystem;
}

export function FeaturedCities({ snapshots, units }: FeaturedCitiesProps) {
  return (
    <Reveal>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
        {snapshots.map(({ city, temperature, weatherCode, isDay }) => {
          const condition = getCondition(weatherCode, isDay);
          return (
            <li key={city.name} className="contents">
              <Link
                href={placeHref(city, units)}
                data-reveal
                className="glass glass-lift flex min-h-36 flex-col justify-between rounded-3xl p-4 sm:p-5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-display truncate text-lg font-medium">{city.name}</p>
                    <p className="truncate text-xs text-white/70">{city.country}</p>
                  </div>
                  <WeatherIcon name={condition.icon} className="size-8 shrink-0" />
                </div>
                <div className="mt-5 flex items-end justify-between gap-2">
                  <p className="font-display text-4xl font-light tabular-nums">
                    {formatTemp(temperature)}
                  </p>
                  <p className="text-right text-xs leading-tight text-white/80">{condition.label}</p>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </Reveal>
  );
}
