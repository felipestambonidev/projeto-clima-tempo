"use client";

import { Star } from "lucide-react";
import { useSyncExternalStore } from "react";
import {
  isSamePlace,
  parseFavorites,
  readFavorites,
  subscribeFavorites,
  toggleFavorite,
  type Favorite,
} from "@/lib/favorites";

export function FavoriteButton({ place }: { place: Favorite }) {
  const raw = useSyncExternalStore(subscribeFavorites, readFavorites, () => null);
  const saved = parseFavorites(raw).some((f) => isSamePlace(f, place));

  return (
    <button
      type="button"
      aria-pressed={saved}
      onClick={() => toggleFavorite(place)}
      className="glass-soft inline-flex min-h-11 shrink-0 items-center gap-2 self-start rounded-full px-4 text-sm font-medium transition hover:bg-white/20 sm:self-auto"
    >
      <Star className={`size-4 ${saved ? "fill-amber-300 text-amber-300" : ""}`} aria-hidden="true" />
      {saved ? "Salva" : "Favoritar"}
    </button>
  );
}
