import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { estimateRisk } from "@/lib/floods/risk";
import { isInSaoPaulo } from "@/lib/geo";
import { floodSearchUrl, getFloodNews } from "@/lib/news/feeds";
import { getRainOutlook } from "@/lib/weather";
import { NewsList } from "./NewsList";

const RISK = { low: "Baixo", attention: "Atenção", high: "Alto" } as const;

interface Props {
  name: string;
  latitude: number;
  longitude: number;
}

/** Risco pela chuva e notícias de alagamento da cidade pesquisada. */
export async function CityFloods({ name, latitude, longitude }: Props) {
  const [outlook, news] = await Promise.all([
    getRainOutlook(latitude, longitude).catch(() => null),
    getFloodNews(name).catch(() => null),
  ]);
  const risk = outlook && estimateRisk(outlook.recent, outlook.nextHours, 0);

  return (
    <section aria-labelledby="alagamentos-cidade" className="glass space-y-3 rounded-3xl p-5 sm:p-6">
      <h2 id="alagamentos-cidade" className="font-display text-xl font-medium">
        Alagamentos em {name}
      </h2>

      {risk && (
        <p className="glass-soft rounded-2xl p-4 text-sm">
          Risco pela chuva nas próximas 6 horas: <b>{RISK[risk.level]}</b>. Estimativa do app, não é
          aviso oficial.
        </p>
      )}

      {news?.length ? (
        <NewsList items={news} />
      ) : (
        <p className="text-sm text-white/75">
          {news ? "Nenhuma notícia de alagamento nos últimos 7 dias." : "Não consegui carregar as notícias agora."}
        </p>
      )}

      <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm font-medium">
        <a
          href={floodSearchUrl(name)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center gap-1.5 underline underline-offset-2"
        >
          Mais notícias
          <ExternalLink className="size-3.5" aria-hidden="true" />
        </a>
        {isInSaoPaulo({ latitude, longitude }) && (
          <Link href="/alagamentos" className="inline-flex min-h-11 items-center underline underline-offset-2">
            Ver mapa e rota
          </Link>
        )}
      </div>
    </section>
  );
}
