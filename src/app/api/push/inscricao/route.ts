import { NextResponse } from "next/server";
import { ZONES } from "@/lib/floods/types";
import { getPushConfig } from "@/lib/push/config";
import { getStore, MAX_SUBSCRIBERS } from "@/lib/push/store";

// Só os serviços de push dos navegadores: o servidor vai fazer pedidos para este endereço.
const PUSH_HOSTS = [
  "fcm.googleapis.com",
  ".push.services.mozilla.com",
  ".push.apple.com",
  ".notify.windows.com",
];

function isPushEndpoint(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 1000) return false;
  try {
    const { protocol, hostname } = new URL(value);
    return (
      protocol === "https:" &&
      PUSH_HOSTS.some((host) => (host.startsWith(".") ? hostname.endsWith(host) : hostname === host))
    );
  } catch {
    return false;
  }
}

const isKey = (value: unknown): value is string =>
  typeof value === "string" && /^[A-Za-z0-9_-]{10,200}={0,2}$/.test(value);

export async function POST(request: Request) {
  if (!getPushConfig()) {
    return NextResponse.json({ error: "Avisos com o site fechado não configurados." }, { status: 503 });
  }

  const body = await request.json().catch(() => null);
  const { endpoint, keys } = body?.subscription ?? {};
  if (!isPushEndpoint(endpoint) || !isKey(keys?.p256dh) || !isKey(keys?.auth)) {
    return NextResponse.json({ error: "Inscrição inválida." }, { status: 400 });
  }

  const zones = ZONES.filter((zone) => Array.isArray(body.zones) && body.zones.includes(zone));
  const store = getStore();
  const current = await store.list();
  if (current.length >= MAX_SUBSCRIBERS && !current.some((s) => s.endpoint === endpoint)) {
    return NextResponse.json({ error: "Limite de inscrições atingido." }, { status: 429 });
  }

  await store.save({ endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth }, zones });
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const body = await request.json().catch(() => null);
  if (!isPushEndpoint(body?.endpoint)) {
    return NextResponse.json({ error: "Inscrição inválida." }, { status: 400 });
  }
  await getStore().remove(body.endpoint);
  return NextResponse.json({ ok: true });
}
