import { connection } from "next/server";
import { getBrazilNews, getFloodNews, getWorldNews } from "@/lib/news/feeds";
import { NewsList } from "./NewsList";

export async function HomeNews() {
  // renderiza a cada visita, para uma falha da fonte não ficar gravada na página estática
  await connection();
  const [floods, brazil, world] = await Promise.all(
    [getFloodNews(), getBrazilNews(), getWorldNews()].map((feed) => feed.catch(() => null)),
  );
  const columns = [
    { title: "Chuvas e alagamentos", items: floods },
    { title: "Brasil", items: brazil },
    { title: "Mundo", items: world },
  ];

  return (
    <section aria-labelledby="noticias" className="space-y-5">
      <h2 id="noticias" className="font-display text-2xl font-medium sm:text-3xl">
        Notícias
      </h2>
      <div className="grid items-start gap-3 sm:gap-4 lg:grid-cols-3">
        {columns.map((column) => (
          <div key={column.title} className="glass rounded-3xl p-5">
            <h3 className="font-display text-lg font-medium">{column.title}</h3>
            <NewsList items={column.items} empty="Nada novo por aqui." />
          </div>
        ))}
      </div>
    </section>
  );
}
