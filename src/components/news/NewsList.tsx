import type { NewsItem } from "@/lib/news/feeds";

const WHEN = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Sao_Paulo",
});

/** `items` null indica que a fonte não respondeu, o que é diferente de não haver notícia. */
export function NewsList({ items, empty }: { items: NewsItem[] | null; empty: string }) {
  if (!items?.length) {
    return <p className="text-sm text-white/75">{items ? empty : "Não consegui carregar as notícias agora."}</p>;
  }

  return (
    <ul className="divide-y divide-white/15">
      {items.map((item) => (
        <li key={item.url}>
          <a href={item.url} target="_blank" rel="noopener noreferrer" className="group block py-3">
            <span className="block text-sm font-medium leading-snug group-hover:underline">{item.title}</span>
            <span className="mt-1 block text-xs text-white/65">
              {item.source}, {WHEN.format(new Date(item.publishedAt))}
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
