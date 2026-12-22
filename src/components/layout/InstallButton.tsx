"use client";

import { Download } from "lucide-react";
import { useEffect, useState } from "react";

interface InstallPrompt extends Event {
  prompt: () => Promise<void>;
}

/** Só aparece quando o navegador oferece instalar (Chrome e Edge; no iPhone é pelo menu). */
export function InstallButton() {
  const [offer, setOffer] = useState<InstallPrompt | null>(null);

  useEffect(() => {
    const onOffer = (event: Event) => {
      event.preventDefault();
      setOffer(event as InstallPrompt);
    };
    window.addEventListener("beforeinstallprompt", onOffer);
    return () => window.removeEventListener("beforeinstallprompt", onOffer);
  }, []);

  if (!offer) return null;

  return (
    <button
      type="button"
      onClick={() => {
        void offer.prompt();
        setOffer(null);
      }}
      className="glass-soft mb-4 inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-medium text-white"
    >
      <Download className="size-4" aria-hidden="true" />
      Instalar o app
    </button>
  );
}
