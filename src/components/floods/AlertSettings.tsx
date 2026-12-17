"use client";

import { Bell, BellOff } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import {
  parsePreferences,
  readPreferences,
  savePreferences,
  subscribePreferences,
} from "@/lib/alert-preferences";
import { ZONES } from "@/lib/floods/types";

async function registerPush(publicKey: string, zones: string[]) {
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: publicKey,
  });
  const response = await fetch("/api/push/inscricao", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ subscription, zones }),
  });
  if (!response.ok) throw new Error("inscrição recusada");
}

async function removePush() {
  const registration = await navigator.serviceWorker.getRegistration();
  const subscription = await registration?.pushManager.getSubscription();
  if (!subscription) return;
  await fetch("/api/push/inscricao", {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ endpoint: subscription.endpoint }),
  });
  await subscription.unsubscribe();
}

export function AlertSettings({ publicKey }: { publicKey: string | null }) {
  const raw = useSyncExternalStore(subscribePreferences, readPreferences, () => null);
  const preferences = parsePreferences(raw);
  const [zones, setZones] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  const selected = zones ?? preferences?.zones ?? [];

  async function enable(nextZones: string[]) {
    setBusy(true);
    setProblem("");
    try {
      if (!("Notification" in window) || !("serviceWorker" in navigator)) {
        setProblem("Este navegador não mostra notificações. No iPhone, adicione o site à tela de início primeiro.");
        return;
      }
      if ((await Notification.requestPermission()) !== "granted") {
        setProblem("A permissão de notificação está bloqueada. Libere nas configurações do site.");
        return;
      }
      await navigator.serviceWorker.register("/sw.js");

      let mode: "push" | "open" = "open";
      if (publicKey) {
        try {
          await registerPush(publicKey, nextZones);
          mode = "push";
        } catch {
          setProblem("Não consegui ativar o aviso com o site fechado. Ele só chega com o site aberto.");
        }
      }
      savePreferences({ mode, zones: nextZones });
    } catch {
      setProblem("Não consegui ativar os avisos. Tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    await removePush().catch(() => {});
    savePreferences(null);
    setBusy(false);
  }

  function toggleZone(zone: string) {
    const next = selected.includes(zone) ? selected.filter((z) => z !== zone) : [...selected, zone];
    setZones(next);
    if (preferences) void enable(next);
  }

  return (
    <div className="glass space-y-4 rounded-3xl p-5 sm:p-6">
      <div className="space-y-1">
        <h2 className="font-display text-xl font-medium">Avisar quando alagar</h2>
        <p className="text-sm text-white/75">
          Escolha as zonas. Sem nenhuma marcada, você recebe avisos da cidade toda.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {ZONES.map((zone) => (
          <button
            key={zone}
            type="button"
            aria-pressed={selected.includes(zone)}
            disabled={busy}
            onClick={() => toggleZone(zone)}
            className="glass-soft min-h-11 rounded-full px-4 text-sm font-medium transition aria-pressed:bg-white aria-pressed:text-slate-900"
          >
            {zone}
          </button>
        ))}
      </div>

      <button
        type="button"
        disabled={busy}
        onClick={() => (preferences ? disable() : enable(selected))}
        className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-slate-900 transition hover:bg-white/90 disabled:opacity-60"
      >
        {preferences ? <BellOff className="size-4" aria-hidden="true" /> : <Bell className="size-4" aria-hidden="true" />}
        {preferences ? "Desativar avisos" : "Ativar avisos"}
      </button>

      <p role="status" className="text-sm text-white/75">
        {problem ||
          (preferences?.mode === "push" && "Avisos ativos, mesmo com o site fechado.") ||
          (preferences?.mode === "open" && "Avisos ativos enquanto o site estiver aberto em uma aba.")}
      </p>
    </div>
  );
}
