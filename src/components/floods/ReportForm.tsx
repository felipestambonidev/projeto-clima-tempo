"use client";

import { useState } from "react";
import { isInSaoPaulo } from "@/lib/geo";

export function ReportForm({ onSent }: { onSent: () => void }) {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  function send(passable: boolean) {
    if (!navigator.geolocation) return setStatus("Este navegador não informa a localização.");
    setBusy(true);
    setStatus("Localizando...");

    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        const { latitude, longitude } = coords;
        if (!isInSaoPaulo({ latitude, longitude })) {
          setStatus("Você está fora da cidade de São Paulo.");
          return setBusy(false);
        }
        try {
          const response = await fetch("/api/relatos", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ latitude, longitude, passable }),
          });
          const body = await response.json();
          setStatus(response.ok ? "Obrigado. Seu relato fica no mapa por 2 horas." : body.error);
          if (response.ok) onSent();
        } catch {
          setStatus("Não consegui enviar o relato.");
        }
        setBusy(false);
      },
      () => {
        setStatus("Preciso da sua localização para marcar o ponto.");
        setBusy(false);
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 },
    );
  }

  return (
    <div className="glass-soft space-y-2 rounded-2xl p-4">
      <p className="font-medium">Está vendo um alagamento agora?</p>
      <p className="text-sm text-white/75">Relate só parado e em segurança. O ponto marcado é onde você está.</p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => send(false)}
          className="min-h-11 rounded-full bg-red-600 px-5 text-sm font-semibold disabled:opacity-60"
        >
          Não dá para passar
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => send(true)}
          className="min-h-11 rounded-full bg-white/20 px-5 text-sm font-semibold disabled:opacity-60"
        >
          Tem água, mas passa
        </button>
      </div>
      <p role="status" className="text-sm text-white/80">
        {status}
      </p>
    </div>
  );
}
