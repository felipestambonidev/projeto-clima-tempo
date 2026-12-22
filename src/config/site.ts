export const siteConfig = {
  name: "Clima Mundo",
  description:
    "Previsão do tempo para qualquer cidade do planeta: temperatura agora, próximas 24 horas e os próximos 15 dias.",
  dataSource: {
    name: "Open-Meteo",
    url: "https://open-meteo.com",
  },
} as const;
