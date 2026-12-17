import { siteConfig } from "@/config/site";

export function Footer() {
  return (
    <footer className="px-4 pb-8 pt-4 text-center text-xs leading-relaxed text-white/70">
      Dados de{" "}
      <a
        href={siteConfig.dataSource.url}
        target="_blank"
        rel="noopener noreferrer"
        className="underline underline-offset-2 hover:text-white"
      >
        {siteConfig.dataSource.name}
      </a>
      , atualizados a cada 10 minutos. Sua localização serve só para buscar o clima e não fica
      guardada no servidor: o último lugar é salvo apenas neste aparelho, para abrir mais rápido. Em
      alagamentos, os endereços da rota são consultados em serviços do OpenStreetMap. As visitas são contadas sem cookies pelo Vercel
      Analytics. Notícias: Agência Brasil e
      Google Notícias.
    </footer>
  );
}
