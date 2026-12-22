"use client";

import { Bell, BellOff } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { WeatherIcon } from "@/components/weather/WeatherIcon";
import {
  parseFavorites,
  readFavorites,
  readNotify,
  saveNotify,
  subscribeFavorites,
} from "@/lib/favorites";
import { placeHref } from "@/lib/routes";
import { getCondition } from "@/lib/weather/codes";
import { formatTemp } from "@/lib/weather/format";

interface Now {
  temperature: number;
  weatherCode: number;
  isDay: boolean;
}

export function FavoriteCities() {
  const raw = useSyncExternalStore(subscribeFavorites, readFavorites, () => null);
  const notify = useSyncExternalStore(subscribeFavorites, readNotify, () => false);
  const favorites = parseFavorites(raw);
  const [now, setNow] = useState<{ key: string; list: Now[] } | null>(null);
  const [problem, setProblem] = useState("");
  const key = favorites.map((f) => `${f.latitude.toFixed(2)},${f.longitude.toFixed(2)}`).join(";");

  useEffect(() => {
    if (!key) return;
    const controller = new AbortController();
    fetch(`/api/favoritas?c=${encodeURIComponent(key)}`, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((body) => body && setNow({ key, list: body.cities }))
      .catch(() => {});
    return () => controller.abort();
  }, [key]);

  if (favorites.length === 0) return null;

  async function toggleNotify() {
    setProblem("");
    if (notify) return saveNotify(false);
    if (!("Notification" in window) || !("serviceWorker" in navigator)) {
      return setProblem("Este navegador não mostra notificações.");
    }
    if ((await Notification.requestPermission()) !== "granted") {
      return setProblem("A permissão de notificação está bloqueada.");
    }
    await navigator.serviceWorker.register("/sw.js");
    saveNotify(true);
  }

  return (
    <section aria-labelledby="favoritas" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="favoritas" className="font-display text-2xl font-medium sm:text-3xl">
          Suas cidades
        </h2>
        <button
          type="button"
          onClick={() => void toggleNotify()}
          className="glass-soft inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-medium"
        >
          {notify ? <BellOff className="size-4" aria-hidden="true" /> : <Bell className="size-4" aria-hidden="true" />}
          {notify ? "Desativar avisos" : "Avisar chuva forte e calor"}
        </button>
      </div>
      {(problem || notify) && (
        <p role="status" className="text-sm text-white/75">
          {problem || "Os avisos chegam enquanto o site estiver aberto."}
        </p>
      )}

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {favorites.map((place, i) => {
          const weather = now?.key === key ? now.list[i] : null;
          return (
            <li key={`${place.latitude},${place.longitude}`}>
              <Link href={placeHref(place)} className="glass glass-lift flex min-h-28 flex-col justify-between rounded-3xl p-4">
                <span className="truncate text-sm font-medium">{place.name}</span>
                <span className="flex items-end justify-between">
                  <span className="font-display text-3xl font-light tabular-nums">
                    {weather ? formatTemp(weather.temperature) : "..."}
                  </span>
                  {weather && (
                    <WeatherIcon name={getCondition(weather.weatherCode, weather.isDay).icon} className="size-7" />
                  )}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
