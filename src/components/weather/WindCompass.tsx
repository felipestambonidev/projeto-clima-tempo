"use client";

import { useRef } from "react";
import { useMotion } from "@/hooks/useMotion";
import { gsap } from "@/lib/gsap";

const CENTER = 70;
const LABELS = [
  { text: "N", angle: 0 },
  { text: "L", angle: 90 },
  { text: "S", angle: 180 },
  { text: "O", angle: 270 },
];

/** A seta aponta para onde o vento sopra; `from` é a direção de onde ele vem. */
export function WindCompass({ from }: { from: number }) {
  const needleRef = useRef<SVGGElement>(null);
  const rootRef = useRef<SVGSVGElement>(null);
  const heading = (from + 180) % 360;

  useMotion(
    (reduced) => {
      if (!needleRef.current) return;
      gsap.fromTo(
        needleRef.current,
        { rotation: reduced ? heading : 0, svgOrigin: `${CENTER} ${CENTER}` },
        {
          rotation: heading,
          svgOrigin: `${CENTER} ${CENTER}`,
          duration: reduced ? 0 : 1.8,
          delay: reduced ? 0 : 0.5,
          ease: "elastic.out(1, 0.5)",
        },
      );
    },
    { scope: rootRef, dependencies: [heading] },
  );

  return (
    <svg
      ref={rootRef}
      viewBox="0 0 140 140"
      className="size-28 shrink-0 sm:size-32"
      role="img"
      aria-label={`Vento vindo de ${Math.round(from)} graus`}
    >
      <circle cx={CENTER} cy={CENTER} r={64} fill="rgb(255 255 255 / 0.06)" stroke="rgb(255 255 255 / 0.3)" />
      {Array.from({ length: 24 }, (_, i) => {
        const major = i % 6 === 0;
        return (
          <line
            key={i}
            x1={CENTER}
            y1={major ? 9 : 10}
            x2={CENTER}
            y2={major ? 17 : 14}
            stroke={major ? "rgb(255 255 255 / 0.9)" : "rgb(255 255 255 / 0.4)"}
            strokeWidth={major ? 2 : 1}
            transform={`rotate(${i * 15} ${CENTER} ${CENTER})`}
          />
        );
      })}
      {LABELS.map(({ text, angle }) => {
        const r = 40;
        const rad = (angle * Math.PI) / 180;
        return (
          <text
            key={text}
            x={CENTER + r * Math.sin(rad)}
            y={CENTER - r * Math.cos(rad) + 4}
            textAnchor="middle"
            fontSize={11}
            fontWeight={600}
            fill="rgb(255 255 255 / 0.7)"
          >
            {text}
          </text>
        );
      })}
      <g ref={needleRef} transform={`rotate(${heading} ${CENTER} ${CENTER})`}>
        <path d="M70 24 L77 74 L70 68 L63 74 Z" fill="#fde68a" />
        <path d="M70 116 L66 90 L70 94 L74 90 Z" fill="rgb(255 255 255 / 0.4)" />
      </g>
      <circle cx={CENTER} cy={CENTER} r={4} fill="#fff" />
    </svg>
  );
}
