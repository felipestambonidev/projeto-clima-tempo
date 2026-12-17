import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FloodBanner } from "@/components/floods/FloodBanner";
import { Reveal } from "@/components/motion/Reveal";
import { SetSky } from "@/components/motion/SetSky";
import { CityFloods } from "@/components/news/CityFloods";
import { CitySearch } from "@/components/search/CitySearch";
import { CurrentWeather } from "@/components/weather/CurrentWeather";
import { DailyForecast } from "@/components/weather/DailyForecast";
import { HourlyForecast } from "@/components/weather/HourlyForecast";
import { WeatherDetails } from "@/components/weather/WeatherDetails";
import { isInSaoPaulo } from "@/lib/geo";
import { first, parseCoordinate, parseUnits } from "@/lib/units";
import { daylightFraction, describeLocation, getForecast, getSkyState } from "@/lib/weather";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

function readPlace(params: { [key: string]: string | string[] | undefined }) {
  const latitude = parseCoordinate(params.lat, -90, 90);
  const longitude = parseCoordinate(params.lon, -180, 180);
  if (latitude === null || longitude === null) return null;

  return {
    latitude,
    longitude,
    name: first(params.nome)?.slice(0, 80) || "Local selecionado",
    region: first(params.regiao)?.slice(0, 80),
    country: first(params.pais)?.slice(0, 80),
    units: parseUnits(params.un),
  };
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: SearchParams;
}): Promise<Metadata> {
  const place = readPlace(await searchParams);
  if (!place) return { title: "Local não encontrado" };
  return { title: `Clima em ${place.name}` };
}

export default async function ClimaPage({ searchParams }: { searchParams: SearchParams }) {
  const place = readPlace(await searchParams);
  if (!place) notFound();

  const forecast = await getForecast(place.latitude, place.longitude, place.units);
  const label = describeLocation(place);
  const { current, daily } = forecast;
  const sky = getSkyState(
    current.weatherCode,
    current.isDay,
    daylightFraction(daily[0].sunrise, daily[0].sunset, current.time),
  );

  return (
    <Reveal className="space-y-4 sm:space-y-5">
      <SetSky sky={sky} />

      <div data-reveal className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
        <Link
          href="/"
          className="glass-soft inline-flex min-h-11 shrink-0 items-center gap-2 self-start rounded-full px-4 text-sm font-medium text-white/90 transition hover:bg-white/20"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Início
        </Link>
        <div className="w-full sm:max-w-xl">
          <Suspense fallback={<div className="glass h-[3.75rem] rounded-full" />}>
            <CitySearch />
          </Suspense>
        </div>
      </div>

      {isInSaoPaulo(place) && (
        <Suspense fallback={null}>
          <FloodBanner />
        </Suspense>
      )}

      <CurrentWeather forecast={forecast} locationLabel={label} />
      <WeatherDetails forecast={forecast} />
      <HourlyForecast hours={forecast.hourly} />
      <DailyForecast days={forecast.daily} />

      {place.country === "Brasil" && (
        <Suspense fallback={<div className="glass shimmer h-64 rounded-3xl" />}>
          <CityFloods name={place.name} latitude={place.latitude} longitude={place.longitude} />
        </Suspense>
      )}
    </Reveal>
  );
}
