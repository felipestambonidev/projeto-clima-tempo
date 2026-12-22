import { TriangleAlert } from "lucide-react";
import { getAirQuality } from "@/lib/weather/extras";
import { weatherAlerts } from "@/lib/weather/insights";
import type { Forecast } from "@/lib/weather/types";

export async function Alerts({ forecast }: { forecast: Forecast }) {
  const air = await getAirQuality(forecast.latitude, forecast.longitude).catch(() => null);
  const alerts = weatherAlerts(forecast, air);
  if (alerts.length === 0) return null;
  const severe = alerts.some((a) => a.severe);

  return (
    <section
      aria-label="Avisos para hoje"
      className={`rounded-3xl border p-5 sm:p-6 ${severe ? "border-red-200/60 bg-red-700/55" : "border-amber-200/50 bg-amber-700/40"}`}
    >
      <ul className="space-y-2">
        {alerts.map((alert) => (
          <li key={alert.id} className="flex items-start gap-3 text-sm font-medium">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {alert.text}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-white/75">Avisos calculados pelo app. Não são alertas oficiais.</p>
    </section>
  );
}
