// O CGE escreve os nomes em maiúsculas, abreviados e quase sempre sem acento.

const WORDS: Record<string, string> = {
  r: "Rua",
  av: "Avenida",
  al: "Alameda",
  pc: "Praça",
  pte: "Ponte",
  vd: "Viaduto",
  tn: "Túnel",
  est: "Estrada",
  rod: "Rodovia",
  lgo: "Largo",
  tv: "Travessa",
  pde: "Padre",
  prof: "Professor",
  dr: "Doutor",
  dra: "Doutora",
  cel: "Coronel",
  gal: "General",
  mal: "Marechal",
  cap: "Capitão",
  sen: "Senador",
  pres: "Presidente",
  gov: "Governador",
  marq: "Marquês",
  visc: "Visconde",
  bra: "Barão",
  sto: "Santo",
  sta: "Santa",
  s: "São",
  sao: "São",
  nsra: "Nossa Senhora",
  maest: "Maestro",
  comen: "Comendador",
  eng: "Engenheiro",
  tiete: "Tietê",
  attilio: "Atílio",
};

const CONNECTORS = new Set(["de", "da", "do", "das", "dos", "e"]);

/** Pistas e sentidos das marginais, que não fazem parte do nome da via. */
const LANE_CODES = /\b(ASCB|CBAS|INTCB|CBINT|EXPRESSA|CENTRAL|LOCAL)\b/g;

export function readableName(raw: string): string {
  return raw
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((word, i) => {
      if (WORDS[word]) return WORDS[word];
      if (i > 0 && CONNECTORS.has(word)) return word;
      return word.replace(/^(\(?)(\p{L})/u, (_, open: string, letter: string) => open + letter.toUpperCase());
    })
    .join(" ");
}

/** Nome da via como o geocodificador espera: sem bairro entre parênteses e sem código de pista. */
export function searchName(raw: string): string {
  return readableName(raw.replace(/\(.*?\)/g, " ").replace(LANE_CODES, " "));
}
