import { cacheLife } from "next/cache";
import { parseFeed, type NewsItem } from "./rss";

export type { NewsItem };

// Agência Brasil (EBC): reprodução livre com crédito.
const AGENCIA_BRASIL = "https://agenciabrasil.ebc.com.br/rss";

// Google Notícias: o feed é oferecido para uso pessoal e não comercial. Em um produto
// comercial, troque por uma API de notícias com licença.
const GOOGLE_NEWS = "https://news.google.com/rss/search";

const FLOOD_TERMS = "(alagamento OR enchente OR inundação)";
const FLOOD_TITLE = /alag|enchente|inunda|chuva|temporal|cheia|transbord/i;

async function fetchFeed(url: string, source: string): Promise<NewsItem[]> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 900, expire: 3600 });

  const response = await fetch(url, {
    headers: { "User-Agent": "ClimaMundo/1.0" },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`Feed indisponível (${response.status}).`);
  return parseFeed(await response.text(), source);
}

function newest(items: NewsItem[], limit: number): NewsItem[] {
  return [...items].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, limit);
}

export async function getBrazilNews(limit = 5) {
  return newest(await fetchFeed(`${AGENCIA_BRASIL}/geral/feed.xml`, "Agência Brasil"), limit);
}

export async function getWorldNews(limit = 5) {
  return newest(await fetchFeed(`${AGENCIA_BRASIL}/internacional/feed.xml`, "Agência Brasil"), limit);
}

/** Página de resultados do Google Notícias, para o leitor continuar a busca. */
export function floodSearchUrl(place: string): string {
  const params = new URLSearchParams({ q: `alagamento "${place}"`, hl: "pt-BR", gl: "BR", ceid: "BR:pt-419" });
  return `https://news.google.com/search?${params}`;
}

/** Notícias dos últimos 7 dias sobre alagamento em uma cidade, ou no país sem `place`. */
export async function getFloodNews(place?: string, limit = 5) {
  const where = place ? `"${place.replace(/"/g, "")}"` : "Brasil";
  const params = new URLSearchParams({
    q: `${FLOOD_TERMS} ${where} when:7d`,
    hl: "pt-BR",
    gl: "BR",
    ceid: "BR:pt-419",
  });
  const items = await fetchFeed(`${GOOGLE_NEWS}?${params}`, "Google Notícias");
  return newest(items.filter((item) => FLOOD_TITLE.test(item.title)), limit);
}
