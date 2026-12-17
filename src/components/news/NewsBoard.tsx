"use client";

import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import { useRef, useState, type KeyboardEvent } from "react";
import { useMotion } from "@/hooks/useMotion";
import { gsap } from "@/lib/gsap";
import type { NewsItem } from "@/lib/news/rss";
import { publishedTime } from "@/lib/news/when";
import { NewsList } from "./NewsList";

export interface NewsTopic {
  id: string;
  label: string;
  /** Null quando a fonte não respondeu. */
  items: NewsItem[] | null;
}

function Lead({ item }: { item: NewsItem }) {
  const { time, day } = publishedTime(item.publishedAt);

  return (
    <a
      data-news
      href={item.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group relative isolate flex min-h-80 flex-col justify-end overflow-hidden p-6 sm:p-8 lg:min-h-[30rem]"
    >
      {item.image ? (
        <>
          <Image
            src={item.image}
            alt=""
            fill
            sizes="(min-width: 1024px) 660px, 100vw"
            className="-z-20 object-cover transition duration-700 group-hover:scale-105"
          />
          <span aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-t from-slate-950 via-slate-950/60 to-transparent" />
        </>
      ) : (
        // sem foto, o horário vira o elemento gráfico, como a temperatura no resto do site
        <>
          <span aria-hidden="true" className="absolute inset-0 -z-20 bg-linear-to-br from-sky-500/35 via-blue-900/40 to-slate-950/70" />
          <span aria-hidden="true" className="font-display absolute right-4 top-3 -z-10 text-[clamp(4.5rem,13vw,9rem)] font-semibold leading-none tracking-tighter text-white/15 tabular-nums">
            {time}
          </span>
        </>
      )}

      <span className="text-xs text-white/75">
        {item.source}, {day} às {time}
      </span>
      <span className="font-display mt-2 block text-balance text-2xl font-semibold leading-tight sm:text-3xl lg:text-4xl">
        {item.title}
      </span>
      <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium">
        Ler matéria
        <ArrowUpRight className="size-4 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
      </span>
    </a>
  );
}

export function NewsBoard({ topics }: { topics: NewsTopic[] }) {
  const [active, setActive] = useState(0);
  const panel = useRef<HTMLDivElement>(null);
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);
  const [lead, ...rest] = topics[active].items ?? [];

  useMotion(
    (reduced) => {
      if (reduced) return;
      gsap.fromTo(
        "[data-news]",
        { opacity: 0, y: 14 },
        { opacity: 1, y: 0, duration: 0.5, stagger: 0.05, ease: "power2.out", clearProps: "transform" },
      );
    },
    { scope: panel, dependencies: [active] },
  );

  function onKeyDown(event: KeyboardEvent) {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = (active + step + topics.length) % topics.length;
    setActive(next);
    tabs.current[next]?.focus();
  }

  return (
    <section aria-labelledby="noticias" className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h2 id="noticias" className="font-display text-2xl font-medium sm:text-3xl">
          Notícias
        </h2>

        <div role="tablist" aria-label="Assunto" onKeyDown={onKeyDown} className="glass relative grid auto-cols-fr grid-flow-col rounded-full p-1">
          {/* marcador que desliza até a aba escolhida */}
          <span
            aria-hidden="true"
            className="absolute inset-y-1 left-1 rounded-full bg-white transition-transform duration-300 ease-out motion-reduce:transition-none"
            style={{ width: `calc((100% - 0.5rem) / ${topics.length})`, transform: `translateX(${active * 100}%)` }}
          />
          {topics.map((topic, i) => (
            <button
              key={topic.id}
              ref={(element) => {
                tabs.current[i] = element;
              }}
              type="button"
              role="tab"
              id={`aba-${topic.id}`}
              aria-selected={i === active}
              aria-controls="painel-noticias"
              tabIndex={i === active ? 0 : -1}
              onClick={() => setActive(i)}
              className="relative min-h-10 rounded-full px-4 text-sm font-medium transition-colors aria-selected:text-slate-900 sm:px-6"
            >
              {topic.label}
            </button>
          ))}
        </div>
      </div>

      <div
        ref={panel}
        id="painel-noticias"
        role="tabpanel"
        aria-labelledby={`aba-${topics[active].id}`}
        className="glass overflow-hidden rounded-[2rem]"
      >
        {lead ? (
          <div key={topics[active].id} className="grid lg:grid-cols-5">
            <div className="grid lg:col-span-3">
              <Lead item={lead} />
            </div>
            <div className="p-4 pr-5 sm:p-6 lg:col-span-2">
              <NewsList items={rest} />
            </div>
          </div>
        ) : (
          <p className="p-6 text-sm text-white/75">
            {topics[active].items ? "Nada novo por aqui." : "Não consegui carregar as notícias agora."}
          </p>
        )}
      </div>
    </section>
  );
}
