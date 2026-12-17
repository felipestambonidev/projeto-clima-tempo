import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { sendNotification, setVapidDetails, WebPushError } from "web-push";
import { todayInSaoPaulo } from "@/lib/floods/date";
import { describeAlert, pointsToNotify } from "@/lib/floods/message";
import { getFloodReport } from "@/lib/floods/report";
import { getPushConfig } from "@/lib/push/config";
import { getStore } from "@/lib/push/store";

const digest = (value: string) => createHash("sha256").update(value).digest();

// Chamado a cada poucos minutos por um agendador, com "Authorization: Bearer CRON_SECRET".
export async function GET(request: Request) {
  const given = request.headers.get("authorization") ?? "";
  const secret = process.env.CRON_SECRET;
  const config = getPushConfig();
  if (!secret || !config) {
    return NextResponse.json({ error: "Avisos não configurados." }, { status: 503 });
  }
  if (!timingSafeEqual(digest(given), digest(`Bearer ${secret}`))) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const report = await getFloodReport(todayInSaoPaulo());
  const closed = pointsToNotify(report.points, []);
  const store = getStore();
  const sent = closed.length ? await store.wasSent(closed.map((p) => p.id)) : [];
  const fresh = closed.filter((_, i) => !sent[i]);
  if (fresh.length === 0) return NextResponse.json({ fresh: 0, delivered: 0 });

  setVapidDetails(config.subject, config.publicKey, config.privateKey);
  let delivered = 0;

  for (const subscriber of await store.list()) {
    const points = pointsToNotify(fresh, subscriber.zones);
    if (points.length === 0) continue;
    try {
      await sendNotification(subscriber, JSON.stringify(describeAlert(points)), { TTL: 3600 });
      delivered++;
    } catch (error) {
      // 404 e 410: o navegador cancelou a inscrição
      if (error instanceof WebPushError && [404, 410].includes(error.statusCode)) {
        await store.remove(subscriber.endpoint);
      }
    }
  }

  await store.markSent(fresh.map((p) => p.id));
  return NextResponse.json({ fresh: fresh.length, delivered });
}
