"use client";

import { useEffect, useSyncExternalStore } from "react";
import { parseFavorites, readFavorites, readNotify, subscribeFavorites } from "@/lib/favorites";
import type { WeatherAlert } from "@/lib/weather/insights";

const SEEN_KEY = "clima:avisos-clima-vistos";
const INTERVAL_MS = 30 * 60 * 1000;

async function check(raw: string | null) {
  const today = new Date().toLocaleDateString("sv");
  const seen: string[] = JSON.parse(localStorage.getItem(SEEN_KEY) ?? "[]");

  for (const place of parseFavorites(raw)) {
    const response = await fetch(`/api/avisos?lat=${place.latitude}&lon=${place.longitude}`);
    if (!response.ok) continue;
    const { alerts } = (await response.json()) as { alerts: WeatherAlert[] };

    // um aviso de cada tipo por cidade a cada dia
    const fresh = alerts.filter((a) => ["rain", "heat", "wind"].includes(a.id));
    for (const alert of fresh) {
      const id = `${today}|${place.name}|${alert.id}`;
      if (seen.includes(id)) continue;
      const registration = await navigator.serviceWorker.ready;
      await registration.showNotification(place.name, { body: alert.text, icon: "/apple-icon.png", tag: id });
      seen.push(id);
    }
  }
  localStorage.setItem(SEEN_KEY, JSON.stringify(seen.slice(-100)));
}

/** Avisos de chuva forte, calor e vento nas favoritas, enquanto o site está aberto. */
export function WeatherWatcher() {
  const raw = useSyncExternalStore(subscribeFavorites, readFavorites, () => null);
  const enabled = useSyncExternalStore(subscribeFavorites, readNotify, () => false);

  useEffect(() => {
    if (!enabled || !("Notification" in window) || Notification.permission !== "granted") return;
    const run = () => void check(raw).catch(() => {});
    run();
    const timer = setInterval(run, INTERVAL_MS);
    return () => clearInterval(timer);
  }, [raw, enabled]);

  return null;
}
