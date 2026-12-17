import { connection } from "next/server";
import { getBrazilNews, getFloodNews, getWorldNews } from "@/lib/news/feeds";
import { NewsBoard } from "./NewsBoard";

const PER_TOPIC = 6;

export async function HomeNews() {
  // renderiza a cada visita, para uma falha da fonte não ficar gravada na página estática
  await connection();
  const [floods, brazil, world] = await Promise.all(
    [getFloodNews(undefined, PER_TOPIC), getBrazilNews(PER_TOPIC), getWorldNews(PER_TOPIC)].map((feed) =>
      feed.catch(() => null),
    ),
  );

  return (
    <NewsBoard
      topics={[
        { id: "chuvas", label: "Chuvas", items: floods },
        { id: "brasil", label: "Brasil", items: brazil },
        { id: "mundo", label: "Mundo", items: world },
      ]}
    />
  );
}
