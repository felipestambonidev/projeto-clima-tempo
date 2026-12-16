"use client";

import { useRef, type ReactNode } from "react";
import { useMotion } from "@/hooks/useMotion";
import { gsap } from "@/lib/gsap";

interface RevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
}

/** Anima os filhos marcados com data-reveal (entrada), data-grow (barras) e data-draw (traço SVG). */
export function Reveal({ children, className, delay = 0 }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);

  useMotion(
    (reduced) => {
      const root = ref.current;
      if (reduced || !root) return;

      // elementos dentro de um Reveal aninhado ficam por conta dele
      const own = <T extends Element>(selector: string) =>
        gsap.utils
          .toArray<T>(selector, root)
          .filter((el) => el.closest("[data-reveal-scope]") === root);

      const items = own<HTMLElement>("[data-reveal]");
      const bars = own<HTMLElement>("[data-grow]");
      const strokes = own<SVGElement>("[data-draw]");

      const tl = gsap.timeline({ delay, defaults: { ease: "power3.out" } });

      if (items.length) {
        tl.fromTo(
          items,
          { opacity: 0, y: 28 },
          { opacity: 1, y: 0, duration: 0.9, stagger: 0.09, clearProps: "transform" },
        );
      }
      if (bars.length) {
        tl.fromTo(bars, { scaleX: 0 }, { scaleX: 1, duration: 1.2, stagger: 0.05, ease: "expo.out" }, 0.45);
      }
      if (strokes.length) {
        tl.fromTo(
          strokes,
          { strokeDashoffset: 1 },
          { strokeDashoffset: 0, duration: 1.5, ease: "power2.inOut" },
          0.5,
        );
      }
    },
    { scope: ref },
  );

  return (
    <div ref={ref} data-reveal-scope="" className={className}>
      {children}
    </div>
  );
}
