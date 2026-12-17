export interface PushConfig {
  publicKey: string;
  privateKey: string;
  subject: string;
}

export function getUpstash() {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url, token } : null;
}

/** Null enquanto faltar chave ou onde guardar as inscrições (na Vercel, o disco é só leitura). */
export function getPushConfig(): PushConfig | null {
  const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT, VERCEL } = process.env;
  if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY || !VAPID_SUBJECT) return null;
  if (VERCEL && !getUpstash()) return null;
  return { publicKey: VAPID_PUBLIC_KEY, privateKey: VAPID_PRIVATE_KEY, subject: VAPID_SUBJECT };
}

export function getPushPublicKey(): string | null {
  return getPushConfig()?.publicKey ?? null;
}
