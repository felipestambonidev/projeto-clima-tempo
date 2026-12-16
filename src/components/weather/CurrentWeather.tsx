import { MapPin } from "lucide-react";
import { AnimatedNumber } from "@/components/motion/AnimatedNumber";
import { formatTemp, getCondition, type Forecast } from "@/lib/weather";
import { WeatherIcon } from "./WeatherIcon";

interface CurrentWeatherProps {
  forecast: Forecast;
  locationLabel: string;
}

export function CurrentWeather({ forecast, locationLabel }: CurrentWeatherProps) {
  const { current, daily } = forecast;
  const condition = getCondition(current.weatherCode, current.isDay);
  const today = daily[0];
  const [date, time] = current.time.split("T");
  const [y, m, d] = date.split("-").map(Number);
  const dateLabel = new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });

  return (
    <section
      data-reveal
      aria-labelledby="clima-atual"
      className="text-on-sky flex flex-col items-center px-2 pb-6 pt-6 text-center sm:pb-10 sm:pt-12"
    >
      <h1
        id="clima-atual"
        className="font-display flex max-w-full items-center gap-2 text-2xl font-medium sm:text-4xl"
      >
        <MapPin className="size-5 shrink-0 text-white/80 sm:size-6" aria-hidden="true" />
        <span className="truncate">{locationLabel}</span>
      </h1>
      <p className="mt-1 text-sm text-white/85 first-letter:uppercase">
        {dateLabel}, {time} no horário local
      </p>

      <p
        className="font-display mt-4 flex items-start font-extralight leading-[0.85] tracking-[-0.04em]"
        aria-label={`${Math.round(current.temperature)} graus`}
      >
        <AnimatedNumber
          value={current.temperature}
          className="text-[clamp(7rem,32vw,13rem)] tabular-nums"
        />
        <span className="mt-3 text-[clamp(3rem,11vw,6rem)] font-light text-white/85">°</span>
      </p>

      <p className="font-display mt-2 flex items-center gap-3 text-2xl font-medium sm:text-3xl">
        <WeatherIcon name={condition.icon} className="size-8 sm:size-9" />
        {condition.label}
      </p>
      <p className="mt-2 text-base text-white/90 sm:text-lg">
        Máx. {formatTemp(today.temperatureMax)} · Mín. {formatTemp(today.temperatureMin)} · Sensação{" "}
        {formatTemp(current.apparentTemperature)}
      </p>
    </section>
  );
}
