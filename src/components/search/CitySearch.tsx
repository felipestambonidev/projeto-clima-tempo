"use client";

import { Loader2, LocateFixed, MapPin, Search } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { locateUser } from "@/lib/geolocation";
import { placeHref } from "@/lib/routes";
import { parseUnits } from "@/lib/units";
import type { City } from "@/lib/weather";

type Status = "idle" | "loading" | "done" | "error";

interface SearchResult {
  term: string;
  cities: City[];
  failed: boolean;
}

const LOCATE_ERRORS = {
  denied: "A localização está bloqueada neste navegador. Libere no cadeado ao lado do endereço.",
  unavailable: "Este navegador não oferece localização.",
  error: "Não consegui descobrir onde você está. Tente de novo.",
} as const;

export function CitySearch() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const units = parseUnits(searchParams.get("un") ?? undefined);

  const listId = useId();
  const containerRef = useRef<HTMLDivElement>(null);

  const [query, setQuery] = useState("");
  const [result, setResult] = useState<SearchResult | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [locating, setLocating] = useState(false);
  const [locateError, setLocateError] = useState<string | null>(null);

  const debounced = useDebouncedValue(query.trim(), 300);

  // carregando = ainda não há resultado para o termo atual
  const settled = result?.term === debounced;
  const status: Status = !settled
    ? debounced.length >= 2
      ? "loading"
      : "idle"
    : result.failed
      ? "error"
      : "done";
  const results = settled ? result.cities : [];

  useEffect(() => {
    if (debounced.length < 2) return;

    const controller = new AbortController();

    fetch(`/api/cidades?q=${encodeURIComponent(debounced)}`, {
      signal: controller.signal,
    })
      .then((res) => {
        if (!res.ok) throw new Error("falha na busca");
        return res.json() as Promise<{ cities: City[] }>;
      })
      .then((data) => {
        setResult({ term: debounced, cities: data.cities, failed: false });
        setActive(-1);
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setResult({ term: debounced, cities: [], failed: true });
      });

    return () => controller.abort();
  }, [debounced]);

  useEffect(() => {
    function onClickOutside(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  function choose(city: City) {
    setOpen(false);
    setQuery("");
    router.push(
      placeHref(
        {
          latitude: city.latitude,
          longitude: city.longitude,
          name: city.name,
          region: city.region,
          country: city.country,
        },
        units,
      ),
    );
  }

  async function useMyLocation() {
    setLocating(true);
    setLocateError(null);
    const state = await locateUser(units);
    setLocating(false);

    if (state.status === "ready") {
      router.push(placeHref(state.data.place, units));
    } else if (state.status !== "locating") {
      setLocateError(LOCATE_ERRORS[state.status]);
    }
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (!open || results.length === 0) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((i) => (i + 1) % results.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((i) => (i <= 0 ? results.length - 1 : i - 1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      choose(results[active >= 0 ? active : 0]);
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  }

  const showPanel = open && query.trim().length >= 2;

  return (
    <div ref={containerRef} className="relative w-full">
      <label htmlFor={`${listId}-input`} className="sr-only">
        Buscar cidade
      </label>
      <div className="glass flex items-center gap-3 rounded-full py-1.5 pl-5 pr-1.5 transition focus-within:border-white/60">
        <Search className="size-5 shrink-0 text-white/70" aria-hidden="true" />
        <input
          id={`${listId}-input`}
          type="search"
          role="combobox"
          aria-expanded={showPanel}
          aria-controls={listId}
          aria-autocomplete="list"
          autoComplete="off"
          placeholder="Buscar cidade, ex.: Osaka"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          className="min-h-11 w-full min-w-0 bg-transparent text-base text-white outline-none placeholder:text-white/60 [&::-webkit-search-cancel-button]:hidden"
        />
        {status === "loading" && (
          <Loader2 className="size-5 shrink-0 animate-spin text-white/70" aria-label="Buscando" />
        )}
        <button
          type="button"
          onClick={useMyLocation}
          disabled={locating}
          title="Usar minha localização"
          aria-label="Usar minha localização"
          className="glass-soft flex size-11 shrink-0 items-center justify-center rounded-full transition hover:bg-white/20 disabled:opacity-60"
        >
          {locating ? (
            <Loader2 className="size-5 animate-spin" aria-hidden="true" />
          ) : (
            <LocateFixed className="size-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {locateError && (
        <p role="alert" className="mt-3 px-5 text-sm text-amber-200">
          {locateError}
        </p>
      )}

      {showPanel && (
        <ul
          id={listId}
          role="listbox"
          className="glass-strong absolute z-20 mt-3 w-full overflow-hidden rounded-3xl py-2"
        >
          {status === "error" && (
            <li className="px-5 py-3 text-sm text-red-200">
              Não consegui buscar agora. Tente de novo em instantes.
            </li>
          )}
          {status === "done" && results.length === 0 && (
            <li className="px-5 py-3 text-sm text-white/80">
              Nenhuma cidade encontrada para &ldquo;{debounced}&rdquo;.
            </li>
          )}
          {results.map((city, i) => (
            <li
              key={city.id}
              role="option"
              aria-selected={i === active}
              onMouseEnter={() => setActive(i)}
              onClick={() => choose(city)}
              className={`flex min-h-12 cursor-pointer items-center gap-3 px-5 py-2.5 text-sm ${
                i === active ? "bg-white/15" : ""
              }`}
            >
              <MapPin className="size-4 shrink-0 text-amber-200" aria-hidden="true" />
              <span className="truncate">
                <span className="font-medium">{city.name}</span>
                <span className="text-white/70">
                  {" "}
                  {[city.region, city.country].filter(Boolean).join(", ")}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
