import { readableName } from "@/lib/floods/names";
import type { FloodPoint, FloodReport } from "@/lib/floods/types";
import { todayInSaoPaulo } from "@/lib/floods/date";

function Item({ point }: { point: FloodPoint }) {
  return (
    <li className="glass-soft flex gap-3 rounded-2xl p-3">
      <span
        className={`mt-1.5 size-2.5 shrink-0 rounded-full ${point.passable ? "bg-amber-400" : "bg-red-500"}`}
        aria-hidden="true"
      />
      <div className="min-w-0 text-sm">
        <p className="font-medium">{readableName(point.street)}</p>
        <p className="text-white/75">
          {point.district}, zona {point.zone}. Ref.: {readableName(point.reference)}
        </p>
        <p className="text-white/75">
          {point.passable ? "Transitável" : "Intransitável"}, das {point.start}
          {point.end ? ` às ${point.end}` : ", sem horário de término"}
        </p>
      </div>
    </li>
  );
}

function Points({ points }: { points: FloodPoint[] }) {
  // intransitáveis primeiro, do mais recente para o mais antigo
  const sorted = [...points].sort(
    (a, b) => Number(a.passable) - Number(b.passable) || b.start.localeCompare(a.start),
  );
  return (
    <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {sorted.map((point, i) => (
        <Item key={`${point.id}|${i}`} point={point} />
      ))}
    </ul>
  );
}

export function FloodList({ report }: { report: FloodReport }) {
  const isToday = report.date === todayInSaoPaulo();
  const main = isToday ? report.points.filter((p) => p.active) : report.points;
  const ended = isToday ? report.points.filter((p) => !p.active) : [];
  if (main.length === 0 && ended.length === 0) return null;

  return (
    <section aria-labelledby="pontos" className="glass space-y-4 rounded-3xl p-5 sm:p-6">
      <h2 id="pontos" className="font-display text-xl font-medium">
        Onde alagou
      </h2>
      {main.length > 0 && <Points points={main} />}
      {ended.length > 0 && (
        <details>
          <summary className="min-h-11 cursor-pointer py-3 text-sm font-medium">
            {ended.length} já encerrados hoje
          </summary>
          <Points points={ended} />
        </details>
      )}
    </section>
  );
}
