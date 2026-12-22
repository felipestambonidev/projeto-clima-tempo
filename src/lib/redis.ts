import { getUpstash } from "./push/config";

/** Um comando no Redis pela API REST da Upstash, para hospedagem sem disco. */
export async function redis<T>(...args: string[]): Promise<T> {
  const upstash = getUpstash();
  if (!upstash) throw new Error("Redis não configurado.");
  const response = await fetch(upstash.url, {
    method: "POST",
    headers: { Authorization: `Bearer ${upstash.token}` },
    body: JSON.stringify(args),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Redis respondeu ${response.status}.`);
  return ((await response.json()) as { result: T }).result;
}
