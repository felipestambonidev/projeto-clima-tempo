import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { redis } from "../redis";
import { getUpstash } from "./config";

export interface Subscriber {
  endpoint: string;
  keys: { p256dh: string; auth: string };
  zones: string[];
}

const SUBSCRIBERS = "clima:inscritos";
const SENT = "clima:avisados";
const SENT_TTL_SECONDS = 2 * 24 * 60 * 60;
export const MAX_SUBSCRIBERS = 5000;

interface Store {
  list(): Promise<Subscriber[]>;
  save(subscriber: Subscriber): Promise<void>;
  remove(endpoint: string): Promise<void>;
  wasSent(ids: string[]): Promise<boolean[]>;
  markSent(ids: string[]): Promise<void>;
}

function upstashStore(): Store {
  return {
    async list() {
      // HGETALL devolve [campo, valor, campo, valor...]
      const flat = await redis<string[]>("HGETALL", SUBSCRIBERS);
      return flat.filter((_, i) => i % 2 === 1).map((value) => JSON.parse(value) as Subscriber);
    },
    async save(subscriber) {
      await redis("HSET", SUBSCRIBERS, subscriber.endpoint, JSON.stringify(subscriber));
    },
    async remove(endpoint) {
      await redis("HDEL", SUBSCRIBERS, endpoint);
    },
    async wasSent(ids) {
      const result = await redis<number[]>("SMISMEMBER", SENT, ...ids);
      return result.map(Boolean);
    },
    async markSent(ids) {
      await redis("SADD", SENT, ...ids);
      await redis("EXPIRE", SENT, String(SENT_TTL_SECONDS));
    },
  };
}

interface FileData {
  subscribers: Subscriber[];
  sent: string[];
}

/** Arquivo local, para desenvolvimento ou servidor próprio. */
function fileStore(): Store {
  const file = path.join(process.cwd(), ".data", "push.json");

  async function read(): Promise<FileData> {
    try {
      return JSON.parse(await readFile(file, "utf8")) as FileData;
    } catch {
      return { subscribers: [], sent: [] };
    }
  }
  async function update(change: (data: FileData) => void) {
    const data = await read();
    change(data);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, JSON.stringify(data));
  }

  return {
    list: async () => (await read()).subscribers,
    save: (subscriber) =>
      update((data) => {
        data.subscribers = [...data.subscribers.filter((s) => s.endpoint !== subscriber.endpoint), subscriber];
      }),
    remove: (endpoint) =>
      update((data) => {
        data.subscribers = data.subscribers.filter((s) => s.endpoint !== endpoint);
      }),
    async wasSent(ids) {
      const { sent } = await read();
      return ids.map((id) => sent.includes(id));
    },
    markSent: (ids) =>
      update((data) => {
        data.sent = [...data.sent, ...ids].slice(-2000);
      }),
  };
}

export function getStore(): Store {
  return getUpstash() ? upstashStore() : fileStore();
}
