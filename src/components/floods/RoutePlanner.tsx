"use client";

import { ExternalLink } from "lucide-react";
import { useEffect, useState } from "react";
import { readableName } from "@/lib/floods/names";
import type { LocatedFloodPoint } from "@/lib/floods/types";
import { distance, distanceToPath, type LatLon } from "@/lib/geo";
import type { Report } from "@/lib/reports/types";
import type { DetourResult } from "@/lib/routing/detour";
import type { RouteRain } from "@/lib/routing/rain";
import { AddressField, type ChosenPlace } from "./AddressField";
import { FloodMap } from "./FloodMap";
import { ReportForm } from "./ReportForm";

type Plan = DetourResult & { unplaced: number; rain: RouteRain[] | null };

function rainText(rain: RouteRain[]): string {
  const wet = rain.filter((r) => r.millimeters >= 0.2);
  if (wet.length === 0) return "Sem chuva prevista no caminho.";
  const worst = wet.reduce((a, b) => (b.millimeters > a.millimeters ? b : a));
  return `Chuva prevista no caminho, mais forte perto do km ${Math.round(worst.kilometer)} (${worst.millimeters.toFixed(1).replace(".", ",")} mm por hora).`;
}

// Três pontos do trajeto forçam o Google Maps a seguir caminho parecido.
function googleMapsUrl(from: ChosenPlace, to: ChosenPlace, path: [number, number][]) {
  const waypoints = [0.25, 0.5, 0.75]
    .map((share) => path[Math.floor(path.length * share)])
    .filter(Boolean)
    .map(([lat, lon]) => `${lat},${lon}`)
    .join("|");
  const params = new URLSearchParams({
    api: "1",
    origin: `${from.latitude},${from.longitude}`,
    destination: `${to.latitude},${to.longitude}`,
    travelmode: "driving",
    waypoints,
  });
  return `https://www.google.com/maps/dir/?${params}`;
}

function streets(points: LocatedFloodPoint[]) {
  return [...new Set(points.map((p) => readableName(p.street)))].join(", ");
}

function summary(plan: Plan, from: LatLon, to: LatLon): { title: string; detail: string; safe: boolean } {
  // se o alagamento está na própria partida ou chegada, não existe desvio que resolva
  for (const [place, label] of [
    [from, "partida"],
    [to, "chegada"],
  ] as const) {
    const flooded = plan.unavoidable.find((p) => p.position && distance(p.position, place) <= 150);
    if (flooded) {
      return {
        safe: false,
        title: `A ${label} fica num ponto alagado`,
        detail: `${readableName(flooded.street)} está intransitável. Escolha outro local ou adie a saída.`,
      };
    }
  }
  if (plan.blocked.length === 0) {
    return {
      safe: true,
      title: "Nenhum alagamento intransitável registrado no caminho",
      detail: "Isso não garante que a rua esteja livre. O CGE pode demorar a registrar.",
    };
  }
  if (plan.detour && plan.unavoidable.length === 0) {
    return {
      safe: true,
      title: `Rota desviada de ${plan.blocked.length === 1 ? "um alagamento" : `${plan.blocked.length} alagamentos`}`,
      detail: `Evitando: ${streets(plan.blocked)}.`,
    };
  }
  return {
    safe: false,
    title: "Não achei caminho sem alagamento",
    detail: `Há ponto intransitável em: ${streets(plan.unavoidable)}. Se puder, adie a saída.`,
  };
}

interface Props {
  date: string;
  isToday: boolean;
  reportsEnabled: boolean;
}

export function RoutePlanner({ date, isToday, reportsEnabled }: Props) {
  const [reports, setReports] = useState<Report[]>([]);
  const [sent, setSent] = useState(0);
  const [points, setPoints] = useState<LocatedFloodPoint[]>([]);
  const [mapStatus, setMapStatus] = useState("Posicionando os alagamentos no mapa...");
  const [from, setFrom] = useState<ChosenPlace | null>(null);
  const [to, setTo] = useState<ChosenPlace | null>(null);
  const [result, setResult] = useState<{ key: string; plan?: Plan; error?: string } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const load = () =>
      fetch(`/api/alagamentos?data=${date}&posicoes=1`, { signal: controller.signal })
        .then(async (response) => {
          const body = await response.json();
          if (!response.ok) throw new Error(body.error);
          const list = body.points as LocatedFloodPoint[];
          const missing = list.filter((p) => !p.position).length;
          setPoints(list);
          setMapStatus(
            missing
              ? `${missing} de ${list.length} pontos sem posição no mapa. Eles aparecem na lista abaixo.`
              : "",
          );
        })
        .catch((error: Error) => {
          if (error.name !== "AbortError") setMapStatus(error.message);
        });

    void load();
    const timer = isToday ? setInterval(load, 3 * 60 * 1000) : undefined;
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [date, isToday]);

  // relatos de usuários só valem para o dia de hoje
  useEffect(() => {
    if (!isToday || !reportsEnabled) return;
    const load = () =>
      fetch("/api/relatos")
        .then((response) => (response.ok ? response.json() : null))
        .then((body) => body && setReports(body.reports))
        .catch(() => {});
    void load();
    const timer = setInterval(load, 60 * 1000);
    return () => clearInterval(timer);
  }, [isToday, reportsEnabled, sent]);

  const key = from && to ? `${from.latitude},${from.longitude}>${to.latitude},${to.longitude}` : "";

  useEffect(() => {
    if (!key) return;
    const controller = new AbortController();
    const [de, para] = key.split(">");

    fetch(`/api/rota?${new URLSearchParams({ de, para, data: date })}`, { signal: controller.signal })
      .then(async (response) => {
        const body = await response.json();
        setResult(response.ok ? { key, plan: body } : { key, error: body.error });
      })
      .catch((error: Error) => {
        if (error.name !== "AbortError") setResult({ key, error: "Não consegui calcular a rota." });
      });

    return () => controller.abort();
  }, [key, date]);

  const current = result?.key === key ? result : null;
  const plan = current?.plan;
  const route = plan && (plan.detour ?? plan.direct);
  const info = plan && from && to ? summary(plan, from, to) : null;

  // a mesma via pode ter registros diferentes por sentido: o intransitável prevalece
  const caution =
    plan &&
    streets(plan.caution.filter((c) => !plan.unavoidable.some((u) => u.street === c.street)));

  const reported = route
    ? reports.filter((r) => !r.passable && distanceToPath(r, route.path) <= 150).length
    : 0;

  return (
    <section aria-labelledby="rota" className="glass space-y-4 rounded-3xl p-5 sm:p-6">
      <div className="space-y-1">
        <h2 id="rota" className="font-display scroll-mt-28 text-xl font-medium">
          Traçar rota desviando
        </h2>
        <p className="text-sm text-white/75">
          {isToday
            ? "Considera os pontos que o CGE marca como em andamento."
            : "Simulação: considera tudo que alagou no dia escolhido, não a situação de agora."}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <AddressField label="Partida" placeholder="Rua, número ou lugar" onChoose={setFrom} allowMyLocation />
        <AddressField label="Chegada" placeholder="Para onde você vai" onChoose={setTo} />
      </div>

      <div role="status" aria-live="polite">
        {key && !current && <p className="text-sm text-white/80">Calculando a rota...</p>}
        {current?.error && <p className="glass-soft rounded-2xl p-4 text-sm">{current.error}</p>}
        {plan && route && info && (
          <div className={`rounded-2xl p-4 ${info.safe ? "glass-soft" : "border border-red-200/60 bg-red-600/50"}`}>
            <p className="font-semibold">{info.title}</p>
            <p className="mt-1 text-sm text-white/85">{info.detail}</p>
            <p className="mt-2 text-sm text-white/85">
              {Math.round(route.minutes)} min e {route.kilometers.toFixed(1).replace(".", ",")} km, sem
              contar o trânsito.
              {caution && ` Há água, mas passável, em: ${caution}.`}
              {plan.unplaced > 0 &&
                ` ${plan.unplaced} pontos intransitáveis não puderam ser posicionados: confira a lista.`}
            </p>
            {reported > 0 && (
              <p className="mt-2 rounded-xl bg-purple-700/60 p-3 text-sm font-medium">
                {reported === 1 ? "Há 1 relato" : `Há ${reported} relatos`} de usuário no caminho dizendo que
                não dá para passar. Não confirmado, mas confira antes de sair.
              </p>
            )}
            {plan.rain && <p className="mt-2 text-sm text-white/85">{rainText(plan.rain)}</p>}
            {info.safe && from && to && (
              <a
                href={googleMapsUrl(from, to, route.path)}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-slate-900"
              >
                Abrir no Google Maps
                <ExternalLink className="size-4" aria-hidden="true" />
              </a>
            )}
            {info.safe && (
              <p className="mt-2 text-xs text-white/70">
                O Google Maps pode recalcular o caminho. Compare com o mapa abaixo antes de sair.
              </p>
            )}
          </div>
        )}
      </div>

      <FloodMap
        points={points}
        from={from}
        to={to}
        path={route?.path}
        reports={isToday ? reports : undefined}
        blockedPath={plan?.detour ? plan.direct.path : undefined}
      />
      <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-white/75">
        <span><i className="mr-1.5 inline-block size-2.5 rounded-full bg-red-600" />Intransitável</span>
        <span><i className="mr-1.5 inline-block size-2.5 rounded-full bg-amber-600" />Transitável</span>
        {isToday && reportsEnabled && (
          <span><i className="mr-1.5 inline-block size-2.5 rounded-full bg-purple-600" />Relato de usuário</span>
        )}
        <span>{mapStatus}</span>
      </p>
      {isToday && reportsEnabled && <ReportForm onSent={() => setSent((n) => n + 1)} />}
    </section>
  );
}
