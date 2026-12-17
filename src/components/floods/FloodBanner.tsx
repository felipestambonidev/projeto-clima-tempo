import { ArrowRight, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { todayInSaoPaulo } from "@/lib/floods/date";
import { getFloodReport } from "@/lib/floods/report";

/** Faixa que só aparece quando há ponto intransitável em andamento. */
export async function FloodBanner() {
  await connection();
  const report = await getFloodReport(todayInSaoPaulo()).catch(() => null);
  const closed = report?.points.filter((p) => p.active && !p.passable).length ?? 0;
  if (closed === 0) return null;

  return (
    <Link
      href="/alagamentos"
      className="flex min-h-14 items-center gap-3 rounded-3xl border border-red-200/60 bg-red-700/60 px-5 py-3 text-sm font-medium"
    >
      <TriangleAlert className="size-5 shrink-0" aria-hidden="true" />
      <span className="flex-1">
        {closed === 1 ? "1 ponto intransitável" : `${closed} pontos intransitáveis`} por alagamento em
        São Paulo agora. Ver mapa e rota.
      </span>
      <ArrowRight className="size-5 shrink-0" aria-hidden="true" />
    </Link>
  );
}
