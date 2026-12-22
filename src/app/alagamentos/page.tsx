import type { Metadata } from "next";
import { connection } from "next/server";
import { AlertSettings } from "@/components/floods/AlertSettings";
import { FloodList } from "@/components/floods/FloodList";
import { FloodOverview } from "@/components/floods/FloodOverview";
import { RoutePlanner } from "@/components/floods/RoutePlanner";
import { Reveal } from "@/components/motion/Reveal";
import { SetSky } from "@/components/motion/SetSky";
import { formatDate, parseReportDate, todayInSaoPaulo } from "@/lib/floods/date";
import { CGE_URL, getFloodReport } from "@/lib/floods/report";
import { estimateRisk } from "@/lib/floods/risk";
import { SAO_PAULO } from "@/lib/geo";
import { getPushPublicKey } from "@/lib/push/config";
import { reportsEnabled } from "@/lib/reports/store";
import { first } from "@/lib/units";
import { DEFAULT_SKY, getRainOutlook, getSkyState } from "@/lib/weather";

export const metadata: Metadata = {
  title: "Alagamentos em São Paulo",
  description: "Pontos de alagamento registrados pelo CGE, risco pela chuva e rota que desvia.",
};

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default async function AlagamentosPage({ searchParams }: { searchParams: SearchParams }) {
  // a data de hoje só existe no momento do pedido, nunca no pré-render
  await connection();
  const date = parseReportDate(first((await searchParams).data));
  const today = todayInSaoPaulo();
  const isToday = date === today;

  const [report, outlook] = await Promise.all([
    getFloodReport(date).catch(() => null),
    getRainOutlook(SAO_PAULO.center.latitude, SAO_PAULO.center.longitude).catch(() => null),
  ]);

  const activePoints = report?.points.filter((p) => p.active).length ?? 0;
  const risk = isToday && outlook ? estimateRisk(outlook.recent, outlook.nextHours, activePoints) : null;
  const updatedAt =
    report &&
    new Intl.DateTimeFormat("pt-BR", { timeStyle: "short", timeZone: "America/Sao_Paulo" }).format(
      new Date(report.fetchedAt),
    );

  return (
    <Reveal className="space-y-4 sm:space-y-5">
      <SetSky sky={outlook ? getSkyState(outlook.weatherCode, outlook.isDay) : DEFAULT_SKY} />

      <div data-reveal className="text-on-sky flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <h1 className="font-display text-balance text-4xl font-semibold tracking-tight sm:text-5xl">
            Alagamentos em São Paulo
          </h1>
          <p className="text-sm text-white/85">
            Fonte:{" "}
            <a href={CGE_URL} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
              CGE da Prefeitura
            </a>
            {updatedAt && `, consultado às ${updatedAt}`}
            {!isToday && `. Mostrando ${formatDate(date)}`}.
          </p>
        </div>

        <form action="/alagamentos" className="glass-soft flex items-center gap-2 self-start rounded-full py-1 pl-4 pr-1">
          <label htmlFor="data" className="text-sm text-white/80">
            Dia
          </label>
          <input
            key={date}
            id="data"
            type="date"
            name="data"
            defaultValue={date}
            max={today}
            required
            className="min-h-11 bg-transparent text-sm [color-scheme:dark]"
          />
          <button type="submit" className="min-h-11 rounded-full bg-white/15 px-4 text-sm font-medium hover:bg-white/25">
            Ver
          </button>
        </form>
      </div>

      <FloodOverview report={report} risk={risk} />

      <div data-reveal>
        <RoutePlanner key={date} date={date} isToday={isToday} reportsEnabled={reportsEnabled()} />
      </div>

      {report && (
        <div data-reveal>
          <FloodList report={report} />
        </div>
      )}

      <div data-reveal className="grid gap-4 sm:grid-cols-2">
        <AlertSettings publicKey={getPushPublicKey()} />
        <div className="glass space-y-3 rounded-3xl p-5 text-sm sm:p-6">
          <h2 className="font-display text-xl font-medium">Se a água subir</h2>
          <ul className="list-disc space-y-1.5 pl-5 text-white/85">
            <li>Não atravesse rua alagada, nem a pé nem de carro.</li>
            <li>Bombeiros: 193. Defesa Civil: 199.</li>
            <li>Envie um SMS com o seu CEP para 40199 e receba os alertas da Defesa Civil.</li>
            <li>
              Avisos oficiais de chuva:{" "}
              <a href="https://avisos.inmet.gov.br" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
                INMET
              </a>
              .
            </li>
          </ul>
        </div>
      </div>
    </Reveal>
  );
}
