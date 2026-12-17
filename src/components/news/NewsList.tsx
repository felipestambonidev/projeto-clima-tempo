import type { NewsItem } from "@/lib/news/rss";
import { publishedTime } from "@/lib/news/when";

/** Linha do tempo: o horário à esquerda, as manchetes à direita. */
export function NewsList({ items }: { items: NewsItem[] }) {
  return (
    <ol>
      {items.map((item) => {
        const { time, day } = publishedTime(item.publishedAt);
        return (
          <li key={item.url} data-news>
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group grid grid-cols-[3.25rem_1fr] gap-x-4"
            >
              <time dateTime={item.publishedAt} className="pt-3 text-right tabular-nums">
                <span className="font-display block text-base font-medium leading-none">{time}</span>
                <span className="mt-1 block text-[0.7rem] text-white/55">{day}</span>
              </time>
              <span className="relative border-l border-white/20 py-3 pl-5">
                <span
                  aria-hidden="true"
                  className="absolute -left-[5px] top-4 size-[9px] rounded-full border border-white/60 bg-slate-700 transition group-hover:scale-125 group-hover:bg-white"
                />
                <span className="block text-sm font-medium leading-snug decoration-white/50 underline-offset-4 group-hover:underline">
                  {item.title}
                </span>
                <span className="mt-1 block text-xs text-white/60">{item.source}</span>
              </span>
            </a>
          </li>
        );
      })}
    </ol>
  );
}
