"use client";

import { useRef } from "react";
import { useMotion } from "@/hooks/useMotion";
import { gsap } from "@/lib/gsap";

interface AnimatedNumberProps {
  value: number;
  className?: string;
}

export function AnimatedNumber({ value, className }: AnimatedNumberProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const target = Math.round(value);

  useMotion(
    (reduced) => {
      const el = ref.current;
      if (reduced || !el) return;

      const counter = { v: 0 };
      el.textContent = "0";
      gsap.to(counter, {
        v: target,
        duration: 1.5,
        delay: 0.3,
        ease: "power3.out",
        onUpdate: () => {
          el.textContent = String(Math.round(counter.v));
        },
        onComplete: () => {
          el.textContent = String(target);
        },
      });
    },
    { scope: ref, dependencies: [target] },
  );

  return (
    <span ref={ref} className={className}>
      {target}
    </span>
  );
}
