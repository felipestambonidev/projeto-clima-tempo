import type { FloodPoint } from "./types";

// Lê o HTML de https://www.cgesp.org/v3/alagamentos.jsp. O CGE não oferece API.

const TOKEN =
  /<h1 class="tit-bairros">([^<]*)<|<td class="bairro[^"]*">([^<]*)<|<div class="ponto-de-alagamento">([\s\S]*?)<\/ul>/g;

const EMPTY_DAY = /N(ã|&atilde;)o h(á|&aacute;) registros de alagamentos/i;

function clean(text: string): string {
  return text
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Lança erro se a página mudou de formato, para nunca exibir "nenhum ponto" por engano. */
export function parseFloodPage(html: string, date: string): FloodPoint[] {
  const points: FloodPoint[] = [];
  let zone = "";
  let district = "";

  for (const match of html.matchAll(TOKEN)) {
    const [, zoneTitle, districtName, block] = match;

    if (zoneTitle !== undefined) {
      zone = clean(zoneTitle).replace(/^Zona\s+/i, "");
      continue;
    }
    if (districtName !== undefined) {
      district = clean(districtName);
      continue;
    }

    const status = block.match(/class="(ativo|inativo)-(transitavel|intransitavel)"/);
    const place = block.match(/col-local">\s*De\s+(\d{2}:\d{2})\s+a\s*(\d{2}:\d{2})?\s*<br\s*\/?>([\s\S]*?)<\/li>/);
    const detail = block.match(/Sentido:([\s\S]*?)<br\s*\/?>\s*Refer[^:]*:([\s\S]*?)<\/li>/);
    if (!status || !place || !detail) continue;

    const [, start, end, street] = place;
    const [, direction, reference] = detail;

    points.push({
      id: [date, start, clean(street), clean(reference), clean(direction)].join("|"),
      zone,
      district,
      street: clean(street),
      reference: clean(reference),
      direction: clean(direction),
      passable: status[2] === "transitavel",
      active: status[1] === "ativo",
      start,
      end: end ?? null,
    });
  }

  if (points.length === 0 && !EMPTY_DAY.test(html)) {
    throw new Error("A página do CGE mudou de formato.");
  }
  return points;
}
