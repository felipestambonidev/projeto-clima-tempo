import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { getUpstash } from "../push/config";
import { redis } from "../redis";
import type { Report } from "./types";

const REPORTS = "clima:relatos";
/** Alagamento muda rápido: relato velho atrapalha mais do que ajuda. */
export const REPORT_TTL_MS = 2 * 60 * 60 * 1000;
const COOLDOWN_SECONDS = 5 * 60;
const MAX_REPORTS = 500;

/** Na Vercel o disco é só leitura: sem Redis, os relatos ficam desligados. */
export function reportsEnabled(): boolean {
  return !process.env.VERCEL || getUpstash() !== null;
}

const isFresh = (report: Report) => Date.now() - Date.parse(report.createdAt) < REPORT_TTL_MS;

interface FileData {
  reports: Report[];
  /** quem relatou há pouco: identificador embaralhado -> horário */
  recent: Record<string, number>;
}

const file = () => path.join(process.cwd(), ".data", "relatos.json");

async function readData(): Promise<FileData> {
  try {
    return JSON.parse(await readFile(file(), "utf8")) as FileData;
  } catch {
    return { reports: [], recent: {} };
  }
}

export async function listReports(): Promise<Report[]> {
  if (!getUpstash()) return (await readData()).reports.filter(isFresh);

  // HGETALL devolve [campo, valor, campo, valor...]
  const flat = await redis<string[]>("HGETALL", REPORTS);
  const all = flat.filter((_, i) => i % 2 === 1).map((value) => JSON.parse(value) as Report);
  const stale = all.filter((r) => !isFresh(r));
  if (stale.length) await redis("HDEL", REPORTS, ...stale.map((r) => r.id));
  return all.filter(isFresh);
}

/** Devolve false quando a mesma pessoa relatou há menos de 5 minutos. */
export async function addReport(report: Report, sender: string): Promise<boolean> {
  if (getUpstash()) {
    const allowed = await redis<string | null>("SET", `clima:relato:${sender}`, "1", "NX", "EX", String(COOLDOWN_SECONDS));
    if (!allowed) return false;
    if ((await redis<number>("HLEN", REPORTS)) >= MAX_REPORTS) return false;
    await redis("HSET", REPORTS, report.id, JSON.stringify(report));
    return true;
  }

  const data = await readData();
  const limit = Date.now() - COOLDOWN_SECONDS * 1000;
  if ((data.recent[sender] ?? 0) > limit) return false;
  data.recent = Object.fromEntries(Object.entries(data.recent).filter(([, at]) => at > limit));
  data.recent[sender] = Date.now();
  data.reports = [...data.reports.filter(isFresh), report].slice(-MAX_REPORTS);
  await mkdir(path.dirname(file()), { recursive: true });
  await writeFile(file(), JSON.stringify(data));
  return true;
}
