import { Suspense } from "react";
import { FavoriteCities } from "@/components/favorites/FavoriteCities";
import { FloodBanner } from "@/components/floods/FloodBanner";
import { HomeFloods } from "@/components/floods/HomeFloods";
import { HomeNews } from "@/components/news/HomeNews";
import { Reveal } from "@/components/motion/Reveal";
import { SetSky } from "@/components/motion/SetSky";
import { CitySearch } from "@/components/search/CitySearch";
import { FeaturedCities } from "@/components/weather/FeaturedCities";
import { LocationCard } from "@/components/weather/LocationCard";
import { parseUnits } from "@/lib/units";
import { DEFAULT_SKY, FEATURED_CITIES, getSnapshots, type CitySnapshot } from "@/lib/weather";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function HomePage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="space-y-14 sm:space-y-20">
      <SetSky sky={DEFAULT_SKY} />

      <Suspense fallback={null}>
        <FloodBanner />
      </Suspense>

      <Reveal className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
        <div className="space-y-6 lg:col-span-7">
          <h1
            data-reveal
            className="font-display text-balance text-[clamp(2.5rem,7vw,4.75rem)] font-semibold leading-[1.02] tracking-tight"
          >
            Que tempo faz agora em qualquer lugar do mundo?
          </h1>
          <p data-reveal className="max-w-lg text-pretty text-lg leading-relaxed text-white/80">
            Busque uma cidade, ou deixe o navegador dizer onde você está. Você vê a temperatura,
            o vento, a chance de chuva e os próximos 15 dias.
          </p>
          <div data-reveal className="max-w-xl pt-2">
            <Suspense fallback={<div className="glass h-[3.75rem] rounded-full" />}>
              <CitySearch />
            </Suspense>
          </div>
        </div>

        <div className="lg:col-span-5">
          {/* Reveal próprio: o cartão só hidrata depois do Suspense */}
          <Suspense fallback={<div className="glass min-h-64 rounded-[2rem]" />}>
            <Reveal delay={0.25}>
              <LocationCard />
            </Reveal>
          </Suspense>
        </div>
      </Reveal>

      <FavoriteCities />

      <section aria-labelledby="cidades" className="space-y-5">
        <h2 id="cidades" className="font-display text-2xl font-medium sm:text-3xl">
          Agora pelo mundo
        </h2>
        <Suspense fallback={<FeaturedSkeleton />}>
          <Featured searchParams={searchParams} />
        </Suspense>
      </section>

      <Suspense fallback={<div className="glass shimmer h-40 rounded-3xl" />}>
        <HomeFloods />
      </Suspense>

      <Suspense fallback={<div className="glass shimmer h-80 rounded-3xl" />}>
        <HomeNews />
      </Suspense>
    </div>
  );
}

async function Featured({ searchParams }: { searchParams: SearchParams }) {
  const units = parseUnits((await searchParams).un);

  let snapshots: CitySnapshot[] = [];
  try {
    snapshots = await getSnapshots(FEATURED_CITIES, units);
  } catch {
    // sem as cidades em destaque, a busca continua funcionando
  }

  if (snapshots.length === 0) {
    return (
      <p className="glass rounded-3xl p-6 text-sm text-white/80">
        Não consegui carregar as cidades em destaque agora. A busca acima continua funcionando.
      </p>
    );
  }
  return <FeaturedCities snapshots={snapshots} units={units} />;
}

function FeaturedSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4" aria-busy="true">
      {FEATURED_CITIES.map((city) => (
        <div key={city.name} className="glass shimmer min-h-36 rounded-3xl" />
      ))}
    </div>
  );
}
