import { getYesterday } from "@/lib/weather/extras";
import { formatNumber, formatTemp, UNIT_LABELS } from "@/lib/weather/format";
import type { UnitSystem } from "@/lib/weather/types";

interface Props {
  latitude: number;
  longitude: number;
  units: UnitSystem;
}

export async function YesterdayCheck({ latitude, longitude, units }: Props) {
  const data = await getYesterday(latitude, longitude, units).catch(() => null);
  if (!data) return null;

  const imperial = units === "imperial";
  const temperatureHit = Math.abs(data.forecastMax - data.recordedMax) <= (imperial ? 2.7 : 1.5);
  const rained = (value: number) => value >= (imperial ? 0.04 : 1);
  const rainHit = rained(data.forecastRain) === rained(data.recordedRain);
  const rain = (value: number) => `${formatNumber(value, imperial ? 2 : 0)} ${UNIT_LABELS[units].precip}`;

  const rows = [
    { label: "Máxima", forecast: formatTemp(data.forecastMax), recorded: formatTemp(data.recordedMax), hit: temperatureHit },
    { label: "Chuva", forecast: rain(data.forecastRain), recorded: rain(data.recordedRain), hit: rainHit },
  ];

  return (
    <section aria-labelledby="ontem" className="glass rounded-3xl p-5 sm:p-6">
      <h2 id="ontem" className="font-display text-xl font-medium">
        Ontem a previsão acertou?
      </h2>
      <table className="mt-3 w-full text-sm tabular-nums">
        <thead className="text-xs text-white/65">
          <tr>
            <th className="sr-only">Medida</th>
            <th className="py-1 text-right font-normal">Previsto na véspera</th>
            <th className="py-1 text-right font-normal">Registrado</th>
            <th className="sr-only">Resultado</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label} className="border-t border-white/10">
              <th scope="row" className="py-2.5 text-left font-medium">
                {row.label}
              </th>
              <td className="text-right">{row.forecast}</td>
              <td className="text-right">{row.recorded}</td>
              <td className={`pl-3 text-right font-semibold ${row.hit ? "text-emerald-200" : "text-amber-200"}`}>
                {row.hit ? "Acertou" : "Errou"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-xs text-white/65">
        O “registrado” é a análise do modelo, não a medição de uma estação.
      </p>
    </section>
  );
}
