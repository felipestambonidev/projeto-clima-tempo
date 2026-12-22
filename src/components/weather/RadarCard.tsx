"use client";

import type { Map as LeafletMap, TileLayer } from "leaflet";
import "leaflet/dist/leaflet.css";
import { Pause, Play, Radar } from "lucide-react";
import { useEffect, useRef, useState } from "react";

// RainViewer: últimas 2 horas, zoom máximo 7 e uso gratuito voltado a projetos pessoais.
const FRAMES_URL = "https://api.rainviewer.com/public/weather-maps.json";

interface Frames {
  host: string;
  radar: { past: Array<{ time: number; path: string }> };
}

interface Props {
  latitude: number;
  longitude: number;
}

export function RadarCard({ latitude, longitude }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const layers = useRef<TileLayer[]>([]);
  // o mapa só é baixado se a pessoa pedir
  const [open, setOpen] = useState(false);
  const [times, setTimes] = useState<number[]>([]);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!open) return;
    let map: LeafletMap | null = null;
    let cancelled = false;

    void Promise.all([import("leaflet"), fetch(FRAMES_URL).then((r) => r.json() as Promise<Frames>)])
      .then(([L, data]) => {
        if (cancelled || !container.current) return;
        map = L.map(container.current, { scrollWheelZoom: false, minZoom: 4, maxZoom: 9 }).setView(
          [latitude, longitude],
          7,
        );
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        }).addTo(map);
        L.circleMarker([latitude, longitude], { radius: 6, color: "#fff", weight: 3, fillColor: "#0f172a", fillOpacity: 1 }).addTo(map);

        const frames = data.radar.past;
        layers.current = frames.map((frame) =>
          L.tileLayer(`${data.host}${frame.path}/256/{z}/{x}/{y}/2/1_1.png`, {
            opacity: 0,
            maxNativeZoom: 7,
            attribution: 'Radar: <a href="https://www.rainviewer.com">RainViewer</a>',
          }).addTo(map!),
        );
        setTimes(frames.map((f) => f.time));
        setIndex(frames.length - 1);
      })
      .catch(() => setFailed(true));

    return () => {
      cancelled = true;
      layers.current = [];
      map?.remove();
    };
  }, [open, latitude, longitude]);

  useEffect(() => {
    layers.current.forEach((layer, i) => layer.setOpacity(i === index ? 0.75 : 0));
  }, [index, times]);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % times.length), 600);
    return () => clearInterval(timer);
  }, [playing, times.length]);

  const label = times[index]
    ? new Date(times[index] * 1000).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
    : "";

  return (
    <section aria-labelledby="radar" className="glass space-y-3 rounded-3xl p-5 sm:p-6">
      <h2 id="radar" className="font-display text-xl font-medium">
        Radar de chuva
      </h2>
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-slate-900"
        >
          <Radar className="size-4" aria-hidden="true" />
          Ver as últimas 2 horas
        </button>
      ) : failed ? (
        <p className="text-sm text-white/75">O radar não respondeu. Tente de novo mais tarde.</p>
      ) : (
        <>
          <div className="isolate overflow-hidden rounded-2xl border border-white/20">
            <div ref={container} className="h-80 w-full sm:h-96" aria-label="Mapa do radar de chuva" />
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              aria-label={playing ? "Pausar" : "Animar"}
              className="grid size-11 shrink-0 place-items-center rounded-full bg-white/15 hover:bg-white/25"
            >
              {playing ? <Pause className="size-4" aria-hidden="true" /> : <Play className="size-4" aria-hidden="true" />}
            </button>
            <input
              type="range"
              min={0}
              max={Math.max(times.length - 1, 0)}
              value={index}
              onChange={(event) => {
                setPlaying(false);
                setIndex(Number(event.target.value));
              }}
              aria-label="Horário da imagem"
              className="min-w-0 flex-1 accent-white"
            />
            <span className="w-12 text-right text-sm tabular-nums">{label}</span>
          </div>
        </>
      )}
      <p className="text-xs text-white/65">
        O radar não cobre o Brasil inteiro: área sem cor pode ser falta de chuva ou falta de radar.
      </p>
    </section>
  );
}
