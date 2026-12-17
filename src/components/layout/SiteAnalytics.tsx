"use client";

import { Analytics } from "@vercel/analytics/next";

// A URL da previsão leva as coordenadas do lugar, que podem ser as do próprio visitante:
// só o caminho da página é enviado.
export function SiteAnalytics() {
  return <Analytics beforeSend={(event) => ({ ...event, url: event.url.split("?")[0] })} />;
}
