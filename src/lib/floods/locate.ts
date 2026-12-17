import { distance } from "../geo";
import type { Place } from "../nominatim";
import { searchName } from "./names";
import type { FloodPoint, Precision } from "./types";

type Search = (query: string, limit: number) => Promise<Place[]>;

export interface Position {
  latitude: number;
  longitude: number;
  precision: Precision;
}

/** Chave do mesmo ponto em dias diferentes. */
export function spotKey(point: Pick<FloodPoint, "street" | "reference">): string {
  return `${point.street}|${point.reference}`;
}

function vertices(places: Place[]): { latitude: number; longitude: number }[] {
  return places.flatMap((place) =>
    place.path.length
      ? place.path.map(([latitude, longitude]) => ({ latitude, longitude }))
      : [{ latitude: place.latitude, longitude: place.longitude }],
  );
}

/**
 * Posição aproximada do ponto. O CGE informa só a via e uma referência em texto, então
 * procura as duas e usa o trecho em que os traçados se encontram. Devolve null quando não
 * dá para saber o trecho: um ponto no lugar errado seria pior que nenhum.
 */
export async function locatePoint(
  point: Pick<FloodPoint, "street" | "reference">,
  search: Search,
): Promise<Position | null> {
  const street = searchName(point.street);
  const reference = searchName(point.reference);
  const at = (place: { latitude: number; longitude: number }, precision: Precision): Position => ({
    latitude: Number(place.latitude.toFixed(5)),
    longitude: Number(place.longitude.toFixed(5)),
    precision,
  });

  // referência numérica: pode ser o número do imóvel
  if (/^\d+$/.test(reference)) {
    const [found] = await search(`${street}, ${reference}`, 1);
    const sameNumber = found && `${found.name}, ${found.detail}`.split(", ").includes(reference);
    return sameNumber ? at(found, "address") : null;
  }

  let references = await search(reference, 20);
  // pontes, viadutos e praças já são um lugar pontual
  if (/^(Ponte|Viaduto|Praça)\b/.test(reference)) {
    // o CGE às vezes junta um apelido ao nome: tenta de novo só com o começo
    const short = reference.split(" ").slice(0, 3).join(" ");
    if (references.length === 0 && short !== reference) references = await search(short, 1);
    if (references[0]) return at(references[0], "reference");
  }
  if (references.length === 0) return null;

  let best: { latitude: number; longitude: number; meters: number } | null = null;
  const others = vertices(references);
  for (const a of vertices(await search(street, 40))) {
    for (const b of others) {
      const meters = distance(a, b);
      if (!best || meters < best.meters) best = { ...a, meters };
    }
  }

  return best && best.meters <= 250 ? at(best, "crossing") : null;
}
