export interface NewsItem {
  title: string;
  url: string;
  source: string;
  /** ISO 8601. */
  publishedAt: string;
  /** Só a Agência Brasil manda foto no feed. */
  image?: string;
}

export const IMAGE_HOST = "https://imagens.ebc.com.br/";

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

function decode(text: string): string {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&(#x?[0-9a-f]+|\w+);/gi, (whole, code: string) => {
      if (code[0] !== "#") return ENTITIES[code.toLowerCase()] ?? whole;
      const number = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : Number(code.slice(1));
      return number > 0 && number <= 0x10ffff ? String.fromCodePoint(number) : whole;
    })
    .trim();
}

function tag(item: string, name: string): string {
  return decode(item.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`))?.[1] ?? "");
}

/** Só título, link, veículo e data: o texto da notícia fica no site de origem. */
export function parseFeed(xml: string, fallbackSource: string): NewsItem[] {
  return xml.split("<item>").slice(1).flatMap((item) => {
    const url = tag(item, "link");
    const date = new Date(tag(item, "pubDate"));
    const source = tag(item, "source") || fallbackSource;
    let title = tag(item, "title");
    // o Google Notícias repete o nome do veículo no fim do título
    if (title.endsWith(` - ${source}`)) title = title.slice(0, -source.length - 3);

    if (!title || !/^https?:\/\//.test(url) || Number.isNaN(date.getTime())) return [];
    const photo = tag(item, "imagem-destaque");
    const image = photo.startsWith(IMAGE_HOST) ? photo : undefined;
    return [{ title, url, source, publishedAt: date.toISOString(), image }];
  });
}
