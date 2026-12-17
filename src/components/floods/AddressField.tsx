"use client";

import { LocateFixed, Search } from "lucide-react";
import { useId, useState } from "react";
import { isInSaoPaulo, type LatLon } from "@/lib/geo";

export interface ChosenPlace extends LatLon {
  name: string;
}

interface Result extends ChosenPlace {
  detail: string;
}

interface Props {
  label: string;
  placeholder: string;
  onChoose: (place: ChosenPlace | null) => void;
  allowMyLocation?: boolean;
}

// A busca só acontece ao enviar: o serviço de endereços não permite autocompletar.
export function AddressField({ label, placeholder, onChoose, allowMyLocation }: Props) {
  const id = useId();
  const [text, setText] = useState("");
  const [results, setResults] = useState<Result[]>([]);
  const [status, setStatus] = useState("");

  async function search() {
    if (text.trim().length < 3) return setStatus("Digite ao menos 3 letras.");
    setStatus("Buscando...");
    setResults([]);
    try {
      const response = await fetch(`/api/enderecos?q=${encodeURIComponent(text)}`);
      if (!response.ok) throw new Error();
      const { places } = (await response.json()) as { places: Result[] };
      setResults(places);
      setStatus(places.length ? "" : "Nada encontrado em São Paulo. Tente a rua e o número.");
    } catch {
      setStatus("A busca de endereços não respondeu. Tente de novo.");
    }
  }

  function choose(place: ChosenPlace) {
    setText(place.name);
    setResults([]);
    setStatus("");
    onChoose(place);
  }

  function locate() {
    if (!navigator.geolocation) return setStatus("Este navegador não informa a localização.");
    setStatus("Localizando...");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const place = { name: "Minha localização", latitude: coords.latitude, longitude: coords.longitude };
        if (isInSaoPaulo(place)) choose(place);
        else setStatus("Você está fora da cidade de São Paulo. Digite um endereço.");
      },
      () => setStatus("Não consegui sua localização. Digite um endereço."),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
    );
  }

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="text-sm font-medium text-white/85">
        {label}
      </label>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void search();
        }}
        className="glass-soft flex items-center gap-1 rounded-full py-1 pl-4 pr-1 focus-within:!border-white/70"
      >
        <input
          id={id}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            onChoose(null);
          }}
          placeholder={placeholder}
          autoComplete="off"
          className="min-h-11 min-w-0 flex-1 bg-transparent text-base focus-visible:!outline-none placeholder:text-white/50"
        />
        {allowMyLocation && (
          <button
            type="button"
            onClick={locate}
            aria-label="Usar minha localização"
            className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-white/15"
          >
            <LocateFixed className="size-5" aria-hidden="true" />
          </button>
        )}
        <button
          type="submit"
          aria-label={`Buscar ${label.toLowerCase()}`}
          className="grid size-11 shrink-0 place-items-center rounded-full bg-white/15 hover:bg-white/25"
        >
          <Search className="size-5" aria-hidden="true" />
        </button>
      </form>

      {results.length > 0 && (
        <ul className="glass-strong divide-y divide-white/10 overflow-hidden rounded-2xl">
          {results.map((result, i) => (
            <li key={`${result.latitude},${result.longitude},${i}`}>
              <button
                type="button"
                onClick={() => choose(result)}
                className="block min-h-11 w-full px-4 py-2 text-left hover:bg-white/10"
              >
                <span className="block text-sm font-medium">{result.name}</span>
                <span className="block text-xs text-white/65">{result.detail}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p role="status" className="text-sm text-white/70">
        {status}
      </p>
    </div>
  );
}
