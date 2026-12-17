import { NextResponse } from "next/server";
import { parseReportDate } from "@/lib/floods/date";
import { getFloodReport, getLocatedPoints, relevantPoints } from "@/lib/floods/report";

// ?data=AAAA-MM-DD (padrão: hoje). Com ?posicoes=1, inclui a posição aproximada de cada ponto.
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const date = parseReportDate(params.get("data") ?? undefined);

  try {
    const report = await getFloodReport(date);
    const points = params.get("posicoes")
      ? await getLocatedPoints(report)
      : relevantPoints(report);
    return NextResponse.json({ date, fetchedAt: report.fetchedAt, points });
  } catch {
    return NextResponse.json(
      { error: "Não consegui consultar o CGE agora. Isso não quer dizer que não há alagamentos." },
      { status: 502 },
    );
  }
}
