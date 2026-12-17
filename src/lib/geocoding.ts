import { cacheLife } from "next/cache";
import { queryNominatim, type Place } from "./nominatim";

export type { Place };

export async function searchPlaces(query: string, limit = 6): Promise<Place[]> {
  "use cache";
  cacheLife({ stale: 3600, revalidate: 86400, expire: 604800 });
  return queryNominatim(query, limit);
}
