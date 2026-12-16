"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, type ReactNode } from "react";

interface ScrollRowProps {
  title: ReactNode;
  children: ReactNode;
}

/** Lista horizontal sem barra de rolagem: setas no mouse, arrastar no toque. */
export function ScrollRow({ title, children }: ScrollRowProps) {
  const ref = useRef<HTMLDivElement>(null);

  function scroll(direction: -1 | 1) {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({ left: direction * el.clientWidth * 0.8, behavior: "smooth" });
  }

  const arrow =
    "glass-soft hidden size-9 items-center justify-center rounded-full transition hover:bg-white/20 [@media(hover:hover)]:flex";

  return (
    <>
      <div className="flex items-center justify-between gap-4">
        {title}
        <div className="flex gap-2">
          <button type="button" onClick={() => scroll(-1)} aria-label="Horas anteriores" className={arrow}>
            <ChevronLeft className="size-5" aria-hidden="true" />
          </button>
          <button type="button" onClick={() => scroll(1)} aria-label="Próximas horas" className={arrow}>
            <ChevronRight className="size-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        ref={ref}
        className="no-scrollbar -mx-2 mt-5 overflow-x-auto px-2 pb-1 [mask-image:linear-gradient(to_right,#000_calc(100%-3rem),transparent)]"
      >
        {children}
      </div>
    </>
  );
}
