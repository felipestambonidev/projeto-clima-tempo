"use client";

import { useRef } from "react";
import { useMotion } from "@/hooks/useMotion";
import { gsap } from "@/lib/gsap";
import { daylightFraction, formatDuration, formatHour, minutesOfDay } from "@/lib/weather/format";

const CX = 120;
const CY = 112;
const R = 96;

function pointAt(fraction: number) {
  const theta = Math.PI * fraction;
  return { x: CX - R * Math.cos(theta), y: CY - R * Math.sin(theta) };
}

interface SunArcProps {
  sunrise: string;
  sunset: string;
  now: string;
}

export function SunArc({ sunrise, sunset, now }: SunArcProps) {
  const rootRef = useRef<SVGSVGElement>(null);
  const sunRef = useRef<SVGCircleElement>(null);
  const glowRef = useRef<SVGCircleElement>(null);
  const progressRef = useRef<SVGPathElement>(null);

  const start = minutesOfDay(sunrise);
  const end = minutesOfDay(sunset);
  const current = minutesOfDay(now);
  const daylight = end - start;
  const raw = daylightFraction(sunrise, sunset, now);
  const isDay = raw >= 0 && raw <= 1;
  const fraction = Math.min(Math.max(raw, 0), 1);

  const final = pointAt(fraction);

  useMotion(
    (reduced) => {
      const sun = sunRef.current;
      const glow = glowRef.current;
      const progress = progressRef.current;
      if (!sun || !glow || !progress) return;

      const place = (f: number) => {
        const p = pointAt(f);
        sun.setAttribute("cx", String(p.x));
        sun.setAttribute("cy", String(p.y));
        glow.setAttribute("cx", String(p.x));
        glow.setAttribute("cy", String(p.y));
        progress.style.strokeDashoffset = String(1 - f);
      };

      if (reduced) {
        place(fraction);
        return;
      }

      const state = { f: 0 };
      place(0);
      gsap.to(state, {
        f: fraction,
        duration: 2.2,
        delay: 0.6,
        ease: "power3.inOut",
        onUpdate: () => place(state.f),
      });
    },
    { scope: rootRef, dependencies: [fraction] },
  );

  const arc = `M${CX - R} ${CY} A${R} ${R} 0 0 1 ${CX + R} ${CY}`;

  return (
    <div>
      <svg
        ref={rootRef}
        viewBox="0 0 240 134"
        className="w-full max-w-sm"
        role="img"
        aria-label={`Nascer do sol às ${formatHour(sunrise)}, pôr do sol às ${formatHour(sunset)}`}
      >
        <path d={arc} fill="none" stroke="rgb(255 255 255 / 0.25)" strokeWidth={2} strokeDasharray="2 6" strokeLinecap="round" />
        <path
          ref={progressRef}
          d={arc}
          pathLength={1}
          fill="none"
          stroke="#fde68a"
          strokeWidth={3}
          strokeLinecap="round"
          strokeDasharray={1}
          strokeDashoffset={1 - fraction}
        />
        <line x1={14} y1={CY} x2={226} y2={CY} stroke="rgb(255 255 255 / 0.3)" />
        {isDay && (
          <>
            <circle ref={glowRef} cx={final.x} cy={final.y} r={16} fill="rgb(253 224 71 / 0.28)" />
            <circle ref={sunRef} cx={final.x} cy={final.y} r={7} fill="#fde68a" />
          </>
        )}
        {!isDay && (
          <>
            <circle ref={glowRef} cx={final.x} cy={final.y} r={0} fill="none" />
            <circle ref={sunRef} cx={final.x} cy={final.y} r={0} fill="none" />
          </>
        )}
        <text x={CX - R} y={CY + 18} textAnchor="middle" fontSize={11} fill="rgb(255 255 255 / 0.85)">
          {formatHour(sunrise)}
        </text>
        <text x={CX + R} y={CY + 18} textAnchor="middle" fontSize={11} fill="rgb(255 255 255 / 0.85)">
          {formatHour(sunset)}
        </text>
      </svg>
      <p className="mt-1 text-sm text-white/80">
        {isDay
          ? `Faltam ${formatDuration(end - current)} para o pôr do sol`
          : raw < 0
            ? `O sol nasce em ${formatDuration(start - current)}`
            : "O sol já se pôs"}
        {" · "}dia de {formatDuration(daylight)}
      </p>
    </div>
  );
}
