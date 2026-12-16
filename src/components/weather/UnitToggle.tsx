"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { parseUnits } from "@/lib/units";
import type { UnitSystem } from "@/lib/weather";

const OPTIONS: Array<{ value: UnitSystem; label: string; full: string }> = [
  { value: "metric", label: "°C", full: "Celsius e km/h" },
  { value: "imperial", label: "°F", full: "Fahrenheit e mph" },
];

export function UnitToggle() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const current = parseUnits(searchParams.get("un") ?? undefined);

  function hrefFor(units: UnitSystem) {
    const params = new URLSearchParams(searchParams.toString());
    if (units === "imperial") params.set("un", "imperial");
    else params.delete("un");
    const query = params.toString();
    return query ? `${pathname}?${query}` : pathname;
  }

  return (
    <nav aria-label="Unidades" className="glass-soft inline-flex rounded-full p-1 text-sm">
      {OPTIONS.map((option) => {
        const active = current === option.value;
        return (
          <Link
            key={option.value}
            href={hrefFor(option.value)}
            replace
            scroll={false}
            title={option.full}
            aria-label={option.full}
            aria-current={active ? "true" : undefined}
            className={`min-w-11 rounded-full px-3.5 py-1.5 text-center font-medium transition ${
              active ? "bg-white text-slate-900" : "text-white/80 hover:text-white"
            }`}
          >
            {option.label}
          </Link>
        );
      })}
    </nav>
  );
}
