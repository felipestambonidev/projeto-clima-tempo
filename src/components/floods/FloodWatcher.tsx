"use client";

import { useEffect, useSyncExternalStore } from "react";
import { parsePreferences, readPreferences, subscribePreferences } from "@/lib/alert-preferences";
import { describeAlert, pointsToNotify } from "@/lib/floods/message";
import type { FloodPoint } from "@/lib/floods/types";

const SEEN_KEY = "clima:avisos-vistos";
const INTERVAL_MS = 3 * 60 * 1000;

async function check(zones: string[]) {
  const response = await fetch("/api/alagamentos");
  if (!response.ok) return;
  const { points } = (await response.json()) as { points: FloodPoint[] };

  const seen: string[] = JSON.parse(localStorage.getItem(SEEN_KEY) ?? "[]");
  const fresh = pointsToNotify(points, zones).filter((p) => !seen.includes(p.id));
  if (fresh.length === 0) return;

  const registration = await navigator.serviceWorker.ready;
  const { title, body } = describeAlert(fresh);
  await registration.showNotification(title, { body, icon: "/apple-icon.png", tag: "alagamento" });
  localStorage.setItem(SEEN_KEY, JSON.stringify([...seen, ...fresh.map((p) => p.id)].slice(-300)));
}

/** Avisos enquanto o site está aberto, para quando o push não está configurado. */
export function FloodWatcher() {
  const raw = useSyncExternalStore(subscribePreferences, readPreferences, () => null);

  useEffect(() => {
    const preferences = parsePreferences(raw);
    if (preferences?.mode !== "open") return;
    if (!("Notification" in window) || Notification.permission !== "granted") return;

    const run = () => void check(preferences.zones).catch(() => {});
    run();
    const timer = setInterval(run, INTERVAL_MS);
    return () => clearInterval(timer);
  }, [raw]);

  return null;
}
