import { createHash, randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { isInSaoPaulo } from "@/lib/geo";
import { addReport, listReports, reportsEnabled } from "@/lib/reports/store";

export async function GET() {
  if (!reportsEnabled()) return NextResponse.json({ reports: [] });
  try {
    return NextResponse.json({ reports: await listReports() });
  } catch {
    return NextResponse.json({ error: "Não consegui ler os relatos." }, { status: 502 });
  }
}

export async function POST(request: Request) {
  if (!reportsEnabled()) {
    return NextResponse.json({ error: "Relatos não configurados." }, { status: 503 });
  }
  // só o próprio site envia relatos
  if (request.headers.get("sec-fetch-site") !== "same-origin") {
    return NextResponse.json({ error: "Origem não permitida." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const latitude = Number(body?.latitude);
  const longitude = Number(body?.longitude);
  if (typeof body?.passable !== "boolean" || !isInSaoPaulo({ latitude, longitude })) {
    return NextResponse.json({ error: "Relatos só valem para a cidade de São Paulo." }, { status: 400 });
  }

  // o IP não é guardado: só um resumo que muda a cada dia, para limitar envios repetidos
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const sender = createHash("sha256").update(`${new Date().toDateString()}|${ip}`).digest("hex").slice(0, 24);
  const round = (n: number) => Math.round(n * 10_000) / 10_000;

  try {
    const saved = await addReport(
      {
        id: randomUUID(),
        latitude: round(latitude),
        longitude: round(longitude),
        passable: body.passable,
        createdAt: new Date().toISOString(),
      },
      sender,
    );
    return saved
      ? NextResponse.json({ ok: true })
      : NextResponse.json({ error: "Você já enviou um relato. Espere alguns minutos." }, { status: 429 });
  } catch {
    return NextResponse.json({ error: "Não consegui salvar o relato." }, { status: 502 });
  }
}
