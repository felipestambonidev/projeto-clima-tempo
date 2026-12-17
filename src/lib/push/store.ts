import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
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

/** Redis pela API REST da Upstash, para hospedagem sem disco. */
function upstashStore({ url, token }: { url: string; token: string }): Store {
  async function command<T>(...args: string[]): Promise<T> {
    const response = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(args),
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`Redis respondeu ${response.status}.`);
    return ((await response.json()) as { result: T }).result;
  }

  return {
    async list() {
      // HGETALL devolve [campo, valor, campo, valor...]
      const flat = await command<string[]>("HGETALL", SUBSCRIBERS);
      return flat.filter((_, i) => i % 2 === 1).map((value) => JSON.parse(value) as Subscriber);
    },
    async save(subscriber) {
      await command("HSET", SUBSCRIBERS, subscriber.endpoint, JSON.stringify(subscriber));
    },
    async remove(endpoint) {
      await command("HDEL", SUBSCRIBERS, endpoint);
    },
    async wasSent(ids) {
      const result = await command<number[]>("SMISMEMBER", SENT, ...ids);
      return result.map(Boolean);
    },
    async markSent(ids) {
      await command("SADD", SENT, ...ids);
      await command("EXPIRE", SENT, String(SENT_TTL_SECONDS));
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
  const upstash = getUpstash();
  return upstash ? upstashStore(upstash) : fileStore();
}
