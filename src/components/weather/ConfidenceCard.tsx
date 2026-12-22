import { getModelDays } from "@/lib/weather/extras";
import { formatNumber, formatTemp, formatWeekday, UNIT_LABELS } from "@/lib/weather/format";
import { agreement } from "@/lib/weather/insights";
import type { UnitSystem } from "@/lib/weather/types";

const LEVEL = {
  high: { text: "Os modelos concordam", dot: "bg-emerald-300" },
  medium: { text: "Alguma divergência", dot: "bg-amber-300" },
  low: { text: "Os modelos discordam", dot: "bg-red-400" },
} as const;

interface Props {
  latitude: number;
  longitude: number;
  units: UnitSystem;
}

export async function ConfidenceCard({ latitude, longitude, units }: Props) {
  const days = await getModelDays(latitude, longitude, units).catch(() => []);
  if (!days.some((day) => agreement(day, units))) return null;
  const unit = UNIT_LABELS[units].precip;

  return (
    <section aria-labelledby="confianca" className="glass rounded-3xl p-5 sm:p-6">
      <h2 id="confianca" className="font-display text-xl font-medium">
        Dá para confiar?
      </h2>
      <p className="mt-1 text-sm text-white/75">Três modelos de previsão, lado a lado.</p>

      <div className="mt-4 grid gap-3 md:grid-cols-3">
        {days.map((day, i) => {
          const level = agreement(day, units);
          if (!level) return null;
          return (
            <div key={day.date} className="glass-soft rounded-2xl p-4">
              <h3 className="font-display font-medium first-letter:uppercase">{formatWeekday(day.date, i)}</h3>
              <p className="mt-1 flex items-center gap-2 text-sm font-medium">
                <span className={`size-2.5 rounded-full ${LEVEL[level].dot}`} aria-hidden="true" />
                {LEVEL[level].text}
              </p>
              <table className="mt-3 w-full text-xs tabular-nums">
                <thead className="sr-only">
                  <tr>
                    <th>Modelo</th>
                    <th>Máxima</th>
                    <th>Chuva</th>
                  </tr>
                </thead>
                <tbody>
                  {day.models.map((model) => (
                    <tr key={model.name} className="border-t border-white/10">
                      <th scope="row" className="py-1.5 text-left font-normal text-white/70">
                        {model.name}
                      </th>
                      <td className="text-right font-medium">{formatTemp(model.max)}</td>
                      <td className="text-right text-cyan-100">
                        {formatNumber(model.rain, units === "imperial" ? 2 : 0)} {unit}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        })}
      </div>
    </section>
  );
}
