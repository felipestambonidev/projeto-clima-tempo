import { todayInSaoPaulo } from "@/lib/floods/date";
import type { FloodReport, FloodRisk } from "@/lib/floods/types";

const RISK = {
  low: { label: "Baixo", color: "bg-emerald-300" },
  attention: { label: "Atenção", color: "bg-amber-300" },
  high: { label: "Alto", color: "bg-red-400" },
} as const;

const millimeters = (value: number) => `${value.toFixed(1).replace(".", ",")} mm`;

export function FloodOverview({ report, risk }: { report: FloodReport | null; risk: FloodRisk | null }) {
  const isToday = report?.date === todayInSaoPaulo();
  const points = report ? (isToday ? report.points.filter((p) => p.active) : report.points) : [];
  const closed = points.filter((p) => !p.passable).length;

  return (
    <div data-reveal className="grid gap-4 sm:grid-cols-2">
      <div className={`rounded-3xl p-5 sm:p-6 ${isToday && closed ? "border border-red-200/60 bg-red-700/55" : "glass"}`}>
        <h2 className="text-sm font-medium text-white/75">
          {isToday ? "Alagamentos agora" : "Registros do dia"}
        </h2>
        {!report ? (
          <p className="mt-2 text-lg font-medium">
            Sem resposta do CGE. Isso não quer dizer que as ruas estejam livres.
          </p>
        ) : points.length === 0 ? (
          <p className="mt-2 text-lg font-medium">
            Nenhum ponto registrado pelo CGE{isToday ? " neste momento" : " neste dia"}.
          </p>
        ) : (
          <p className="mt-2 flex flex-wrap items-baseline gap-x-5">
            <span><b className="font-display text-5xl font-semibold">{closed}</b> intransitáveis</span>
            <span><b className="font-display text-3xl font-semibold">{points.length - closed}</b> transitáveis</span>
          </p>
        )}
      </div>

      {risk && (
        <div className="glass rounded-3xl p-5 sm:p-6">
          <h2 className="text-sm font-medium text-white/75">Risco pela chuva, próximas 6 horas</h2>
          <p className="font-display mt-2 flex items-center gap-3 text-3xl font-semibold">
            <span className={`size-3.5 rounded-full ${RISK[risk.level].color}`} aria-hidden="true" />
            {RISK[risk.level].label}
          </p>
          <p className="mt-2 text-sm text-white/80">
            {millimeters(risk.recentRain)} nas últimas 3 h e {millimeters(risk.comingRain)} previstos.
            Estimativa do app, não é aviso oficial.
          </p>
        </div>
      )}
    </div>
  );
}
