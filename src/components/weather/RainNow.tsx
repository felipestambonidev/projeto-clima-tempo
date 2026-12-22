import { Umbrella } from "lucide-react";
import { compareWithYesterday, rainSentence } from "@/lib/weather/insights";
import { getYesterday } from "@/lib/weather/extras";
import type { Forecast } from "@/lib/weather/types";

/** Resposta direta antes dos números: chuva nas próximas horas e diferença para ontem. */
export async function RainNow({ forecast }: { forecast: Forecast }) {
  const { latitude, longitude, units, current } = forecast;
  const yesterday = await getYesterday(latitude, longitude, units).catch(() => null);
  const difference = compareWithYesterday(
    current.temperature,
    yesterday?.temperatures[Number(current.time.slice(11, 13))],
  );

  return (
    <div className="glass flex items-start gap-4 rounded-3xl p-5 sm:p-6">
      <Umbrella className="mt-1 size-6 shrink-0 text-white/85" aria-hidden="true" />
      <div>
        <p className="font-display text-lg font-medium leading-snug sm:text-xl">{rainSentence(forecast)}</p>
        {difference && <p className="mt-1 text-sm text-white/75">{difference}</p>}
      </div>
    </div>
  );
}
