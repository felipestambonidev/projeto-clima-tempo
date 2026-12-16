"use client";

import { ArrowRight, LocateFixed, LocateOff } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { useUserLocation } from "@/hooks/useUserLocation";
import { placeHref } from "@/lib/routes";
import { skyStore } from "@/lib/sky/store";
import { parseUnits } from "@/lib/units";
// import direto: o índice de lib/weather traz o api.ts, que só roda no servidor
import { getCondition } from "@/lib/weather/codes";
import { formatTemp } from "@/lib/weather/format";
import { getSkyState } from "@/lib/weather/sky";
import type { UnitSystem, UserLocation } from "@/lib/weather/types";
import { WeatherIcon } from "./WeatherIcon";

const MESSAGES = {
  denied: {
    title: "Localização bloqueada",
    text: "O navegador negou o acesso. Para liberar, clique no cadeado ao lado do endereço e permita a localização. Ou busque uma cidade ao lado.",
  },
  unavailable: {
    title: "Sem localização neste aparelho",
    text: "Este navegador não oferece localização. Busque uma cidade pelo nome.",
  },
  error: {
    title: "Não consegui te encontrar",
    text: "A posição demorou demais ou o serviço de clima não respondeu. Tente de novo ou busque uma cidade.",
  },
} as const;

export function LocationCard() {
  const searchParams = useSearchParams();
  const units = parseUnits(searchParams.get("un") ?? undefined);
  const { state, retry, cached } = useUserLocation(units);

  // enquanto confirma a posição, mostra o último lugar guardado
  const shown: { data: UserLocation; note: string | null } | null =
    state.status === "ready"
      ? {
          data: state.data,
          note: state.approximate
            ? "Localização aproximada, pelo seu IP. Permita o acesso do navegador para ver a exata."
            : null,
        }
      : state.status === "locating" && cached
        ? { data: cached, note: "Atualizando a sua posição…" }
        : null;

  const code = shown?.data.weatherCode;
  const isDay = shown?.data.isDay;
  useEffect(() => {
    if (code === undefined || isDay === undefined) return;
    skyStore.set(getSkyState(code, isDay));
  }, [code, isDay]);

  return (
    <section
      data-reveal
      aria-labelledby="onde-voce-esta"
      aria-live="polite"
      aria-busy={state.status === "locating"}
      className="glass flex min-h-64 flex-col justify-between rounded-[2rem] p-6 sm:p-8"
    >
      <p
        id="onde-voce-esta"
        className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-white/70"
      >
        <LocateFixed className="size-4" aria-hidden="true" />
        Onde você está
      </p>

      {shown && <ReadyView data={shown.data} units={units} note={shown.note} />}

      {!shown && state.status === "locating" && (
        <div className="mt-6">
          <div className="shimmer h-9 w-48 rounded-full bg-white/20" />
          <div className="shimmer mt-3 h-4 w-32 rounded-full bg-white/15" />
          <p className="mt-8 text-sm text-white/80">
            Procurando você no mapa. Se o navegador perguntar, permita o acesso à localização.
          </p>
        </div>
      )}

      {(state.status === "denied" ||
        state.status === "unavailable" ||
        state.status === "error") && (
        <div className="mt-6">
          <p className="font-display flex items-center gap-2 text-2xl font-medium">
            <LocateOff className="size-6 shrink-0 text-white/70" aria-hidden="true" />
            {MESSAGES[state.status].title}
          </p>
          <p className="mt-3 text-sm leading-relaxed text-white/80">{MESSAGES[state.status].text}</p>
          {state.status !== "unavailable" && (
            <button
              type="button"
              onClick={retry}
              className="mt-5 min-h-11 rounded-full bg-white px-5 text-sm font-semibold text-slate-900 transition hover:bg-white/90"
            >
              Tentar de novo
            </button>
          )}
        </div>
      )}
    </section>
  );
}

function ReadyView({
  data,
  units,
  note,
}: {
  data: UserLocation;
  units: UnitSystem;
  note: string | null;
}) {
  const condition = getCondition(data.weatherCode, data.isDay);
  const where = [data.place.region, data.place.country].filter(Boolean).join(", ");

  return (
    <div className="mt-6">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="font-display line-clamp-2 text-3xl font-medium">{data.place.name}</p>
          {where && <p className="mt-1 line-clamp-1 text-sm text-white/75">{where}</p>}
        </div>
        <WeatherIcon name={condition.icon} className="size-14 shrink-0" />
      </div>

      <div className="mt-6 flex items-end justify-between gap-4">
        <p className="font-display text-7xl font-extralight leading-none tabular-nums">
          {formatTemp(data.temperature)}
        </p>
        <p className="pb-1 text-right text-base">{condition.label}</p>
      </div>

      {note && <p className="mt-4 text-xs leading-relaxed text-amber-100/90">{note}</p>}

      <Link
        href={placeHref(data.place, units)}
        className="group mt-5 inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-slate-900 transition hover:bg-white/90"
      >
        Ver previsão completa
        <ArrowRight className="size-4 transition group-hover:translate-x-0.5" aria-hidden="true" />
      </Link>
    </div>
  );
}
