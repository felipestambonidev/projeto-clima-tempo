// Gera src/lib/floods/spots.json: a posição dos pontos que o CGE já registrou em certos dias,
// para o app não precisar consultar o geocodificador a cada alagamento repetido.
// Uso: node scripts/localizar-pontos.mts 16/12/2026 10/02/2026
import { readFileSync, writeFileSync } from "node:fs";
import { register } from "node:module";

// o Node precisa da extensão nos imports que o Next resolve sozinho
register(
  "data:text/javascript," +
    encodeURIComponent(
      `export async function resolve(s, c, next) { try { return await next(s, c); } catch (e) { if (s.startsWith(".")) return next(s + ".ts", c); throw e; } }`,
    ),
);

const { parseFloodPage } = await import("../src/lib/floods/parse.ts");
const { locatePoint, spotKey } = await import("../src/lib/floods/locate.ts");
const { queryNominatim } = await import("../src/lib/nominatim.ts");

const FILE = new URL("../src/lib/floods/spots.json", import.meta.url);
const spots: Record<string, unknown> = JSON.parse(readFileSync(FILE, "utf8"));

const cache = new Map<string, ReturnType<typeof queryNominatim>>();
const search = (query: string, limit: number) => {
  const key = `${limit}|${query}`;
  if (!cache.has(key)) cache.set(key, queryNominatim(query, limit));
  return cache.get(key)!;
};

for (const date of process.argv.slice(2)) {
  const url = `https://www.cgesp.org/v3/alagamentos.jsp?dataBusca=${encodeURIComponent(date)}&enviaBusca=Buscar`;
  const html = await (await fetch(url, { headers: { "User-Agent": "ClimaMundo/1.0" } })).text();
  const points = parseFloodPage(html, date);
  console.log(date, points.length, "registros");

  for (const point of points) {
    const key = spotKey(point);
    if (key in spots) continue;
    try {
      const position = await locatePoint(point, search);
      spots[key] = position;
      console.log(position ? position.precision : "não achou", "|", key);
    } catch (error) {
      console.log("erro", "|", key, "|", (error as Error).message);
    }
    writeFileSync(FILE, `${JSON.stringify(spots, null, 1)}\n`);
  }
}
console.log("total:", Object.keys(spots).length);
