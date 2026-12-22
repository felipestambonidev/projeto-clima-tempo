import { getAirQuality } from "@/lib/weather/extras";
import { airLabel } from "@/lib/weather/insights";
import { formatNumber } from "@/lib/weather/format";

export async function AirQualityCard({ latitude, longitude }: { latitude: number; longitude: number }) {
  const air = await getAirQuality(latitude, longitude).catch(() => null);
  if (!air) return null;

  return (
    <section aria-labelledby="ar" className="glass rounded-3xl p-5 sm:p-6">
      <h2 id="ar" className="font-display text-xl font-medium">
        Qualidade do ar
      </h2>
      <p className="mt-3 flex items-baseline gap-3">
        <span className="font-display text-5xl font-semibold tabular-nums">{Math.round(air.index)}</span>
        <span className="text-lg font-medium">{airLabel(air.index)}</span>
      </p>
      {/* escala do índice dos EUA, até 200 */}
      <div className="relative mt-3 h-2 rounded-full bg-linear-to-r from-emerald-300 via-amber-300 to-red-500">
        <span
          aria-hidden="true"
          className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-slate-900"
          style={{ left: `${Math.min(air.index / 2, 100)}%` }}
        />
      </div>
      <dl className="mt-4 grid grid-cols-3 gap-2 text-sm">
        {[
          ["PM2,5", air.pm25],
          ["PM10", air.pm10],
          ["Ozônio", air.ozone],
        ].map(([label, value]) => (
          <div key={label} className="glass-soft rounded-2xl p-3">
            <dt className="text-xs text-white/65">{label}</dt>
            <dd className="font-medium tabular-nums">{formatNumber(Number(value))} µg/m³</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-xs text-white/65">Estimativa de modelo (CAMS), com resolução de dezenas de quilômetros.</p>
    </section>
  );
}
