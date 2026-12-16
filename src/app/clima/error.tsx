"use client";

import Link from "next/link";

export default function ClimaError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="glass mx-auto max-w-lg rounded-[2rem] p-8 text-center sm:p-10">
      <h1 className="font-display text-3xl font-semibold">Não consegui buscar a previsão</h1>
      <p className="mt-3 text-white/80">
        O serviço de clima não respondeu. Pode ser uma falha passageira: tente de novo.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="min-h-11 rounded-full bg-white px-6 text-sm font-semibold text-slate-900 transition hover:bg-white/90"
        >
          Tentar de novo
        </button>
        <Link
          href="/"
          className="glass-soft inline-flex min-h-11 items-center rounded-full px-6 text-sm font-medium transition hover:bg-white/20"
        >
          Voltar ao início
        </Link>
      </div>
    </div>
  );
}
