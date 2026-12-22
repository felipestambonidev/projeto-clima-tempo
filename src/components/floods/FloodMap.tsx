"use client";

import type { LayerGroup, Map as LeafletMap } from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import { readableName } from "@/lib/floods/names";
import type { LocatedFloodPoint } from "@/lib/floods/types";
import type { Report } from "@/lib/reports/types";
import { SAO_PAULO, type LatLon } from "@/lib/geo";

interface Props {
  points: LocatedFloodPoint[];
  from?: LatLon | null;
  to?: LatLon | null;
  /** Caminho mais curto, tracejado quando passa por alagamento. */
  blockedPath?: [number, number][];
  path?: [number, number][];
  reports?: Report[];
}

function popup(point: LocatedFloodPoint): HTMLElement {
  // o texto vem de um site externo: entra como texto, nunca como HTML
  const box = document.createElement("div");
  const title = document.createElement("strong");
  title.textContent = readableName(point.street);
  const detail = document.createElement("div");
  detail.textContent = `${point.passable ? "Transitável" : "Intransitável"}, ${point.start}${point.end ? ` a ${point.end}` : ""}. Ref.: ${readableName(point.reference)}. Posição aproximada.`;
  box.append(title, detail);
  return box;
}

export function FloodMap({ points, from, to, blockedPath, path, reports }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<{ map: LeafletMap; layer: LayerGroup } | null>(null);

  useEffect(() => {
    let instance: LeafletMap | null = null;
    let cancelled = false;

    void import("leaflet").then((L) => {
      if (cancelled || !container.current) return;
      instance = L.map(container.current, { scrollWheelZoom: false }).setView(
        [SAO_PAULO.center.latitude, SAO_PAULO.center.longitude],
        11,
      );
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(instance);
      setMap({ map: instance, layer: L.layerGroup().addTo(instance) });
    });

    return () => {
      cancelled = true;
      instance?.remove();
      setMap(null);
    };
  }, []);

  useEffect(() => {
    if (!map) return;
    let cancelled = false;

    void import("leaflet").then((L) => {
      if (cancelled) return;
      const { layer } = map;
      layer.clearLayers();

      if (blockedPath) {
        L.polyline(blockedPath, { color: "#b91c1c", weight: 4, dashArray: "6 8" }).addTo(layer);
      }
      if (path) L.polyline(path, { color: "#1d4ed8", weight: 6, opacity: 0.85 }).addTo(layer);

      for (const point of points) {
        if (!point.position) continue;
        L.circleMarker([point.position.latitude, point.position.longitude], {
          radius: 9,
          color: "#fff",
          weight: 2,
          fillColor: point.passable ? "#d97706" : "#dc2626",
          fillOpacity: 0.95,
        })
          .bindPopup(popup(point))
          .addTo(layer);
      }

      for (const report of reports ?? []) {
        const minutes = Math.max(1, Math.round((Date.now() - Date.parse(report.createdAt)) / 60000));
        L.circleMarker([report.latitude, report.longitude], {
          radius: 9,
          color: "#fff",
          weight: 3,
          dashArray: "3 4",
          fillColor: report.passable ? "#a855f7" : "#7e22ce",
          fillOpacity: 0.95,
        })
          .bindPopup(
            `Relato de quem passou, há ${minutes} min: ${report.passable ? "tem água, mas passa" : "não dá para passar"}. Não confirmado.`,
          )
          .addTo(layer);
      }

      for (const [place, fill, title] of [
        [from, "#1d4ed8", "Partida"],
        [to, "#0f172a", "Chegada"],
      ] as const) {
        if (!place) continue;
        L.circleMarker([place.latitude, place.longitude], {
          radius: 8,
          color: "#fff",
          weight: 3,
          fillColor: fill,
          fillOpacity: 1,
        })
          .bindTooltip(title)
          .addTo(layer);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [map, points, from, to, blockedPath, path, reports]);

  // separado dos marcadores: atualizar pontos não pode desfazer o zoom de quem está olhando
  useEffect(() => {
    if (!map) return;
    const line = [...(path ?? []), ...(blockedPath ?? [])];
    if (line.length) map.map.fitBounds(line, { padding: [30, 30] });
  }, [map, path, blockedPath]);

  return (
    <div className="isolate overflow-hidden rounded-3xl border border-white/20">
      <div ref={container} className="h-[22rem] w-full sm:h-[30rem]" aria-label="Mapa dos alagamentos" />
    </div>
  );
}
