import { ArrowRight, Route, Search, Waves } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { todayInSaoPaulo } from "@/lib/floods/date";
import { getFloodReport } from "@/lib/floods/report";

const CARD = "glass flex min-h-40 flex-col justify-between gap-4 rounded-3xl p-5";

export async function HomeFloods() {
  await connection();
  const report = await getFloodReport(todayInSaoPaulo()).catch(() => null);
  const active = report?.points.filter((p) => p.active) ?? [];
  const closed = active.filter((p) => !p.passable).length;

  const status = !report
    ? "Sem resposta do CGE agora."
    : active.length === 0
      ? "Nenhum ponto registrado pelo CGE neste momento."
      : `${closed} intransitáveis e ${active.length - closed} transitáveis agora.`;

  return (
    <section aria-labelledby="alagamentos" className="space-y-5">
      <h2 id="alagamentos" className="font-display text-2xl font-medium sm:text-3xl">
        Alagamentos
      </h2>
      <div className="grid gap-3 sm:gap-4 md:grid-cols-3">
        <Link href="/alagamentos" className={`${CARD} glass-lift`}>
          <span className="flex items-center gap-2 text-sm font-medium text-white/75">
            <Waves className="size-4" aria-hidden="true" />
            São Paulo
          </span>
          <span className="text-lg font-medium leading-snug">{status}</span>
          <span className="flex items-center gap-1.5 text-sm font-semibold">
            Ver mapa <ArrowRight className="size-4" aria-hidden="true" />
          </span>
        </Link>

        <Link href="/alagamentos#rota" className={`${CARD} glass-lift`}>
          <span className="flex items-center gap-2 text-sm font-medium text-white/75">
            <Route className="size-4" aria-hidden="true" />
            Rota
          </span>
          <span className="text-lg font-medium leading-snug">
            Veja um caminho que desvia dos pontos intransitáveis.
          </span>
          <span className="flex items-center gap-1.5 text-sm font-semibold">
            Traçar rota <ArrowRight className="size-4" aria-hidden="true" />
          </span>
        </Link>

        <div className={CARD}>
          <span className="flex items-center gap-2 text-sm font-medium text-white/75">
            <Search className="size-4" aria-hidden="true" />
            Outras cidades
          </span>
          <span className="text-lg font-medium leading-snug">
            Pesquise uma cidade do Brasil para ver o risco pela chuva e as notícias de alagamento.
          </span>
          <span className="text-sm text-white/75">Use a busca no topo da página.</span>
        </div>
      </div>
    </section>
  );
}
