<img src="public/logo.svg" alt="Clima Mundo" width="72" height="72">

# Clima Mundo

Previsão do tempo para qualquer cidade do mundo. Ao abrir a home, o app pede a localização e mostra o clima de onde você está; também dá para buscar uma cidade pelo nome. O fundo é um céu desenhado em WebGL que muda com o tempo do lugar (sol, noite, nuvens, chuva, neve, neblina, tempestade), com painéis de vidro por cima.

Os dados vêm da [Open-Meteo](https://open-meteo.com), que é gratuita e não exige chave de API.

## Funcionalidades

- Localização do navegador, com posição aproximada pelo IP enquanto a exata não chega
- Busca de cidades com sugestões e navegação por teclado
- Clima atual, próximas 24 horas e próximos 15 dias
- Vento, umidade, índice UV, pressão, chuva do dia, nascer e pôr do sol
- Unidades métricas (°C, km/h) ou imperiais (°F, mph)
- Painel com 12 cidades do mundo na home
- Alagamentos em São Paulo: pontos registrados pelo CGE, risco pela chuva, mapa e rota que desvia
- Aviso de novos alagamentos por zona, no navegador
- Risco pela chuva e notícias de alagamento ao pesquisar uma cidade do Brasil
- Notícias do Brasil e do mundo na home
- “Posso sair agora?”, comparação com ontem e avisos de chuva forte, calor e vento
- Qualidade do ar e radar de chuva das últimas 2 horas
- Confiança da previsão (ECMWF, GFS e ICON lado a lado) e placar do que foi previsto ontem
- Cidades favoritas, com aviso no navegador, e instalação como app
- Chuva prevista ao longo da rota e relatos de alagamento feitos por usuários
- Layout responsivo

## Stack

- Next.js 16 (App Router, Cache Components) e React 19
- TypeScript
- Tailwind CSS 4
- GSAP para as animações de interface
- WebGL puro para o céu (sem biblioteca 3D)
- lucide-react para os ícones

## Como rodar

Precisa de Node.js 20 ou superior.

```bash
npm install
npm run dev
```

A aplicação sobe em http://localhost:3000. A geolocalização do navegador só funciona em `localhost` ou HTTPS.

```bash
npm run build
npm run start
npm run lint
```

## Estrutura

```
src/
├── app/
│   ├── layout.tsx                 layout raiz, fontes e script inicial
│   ├── page.tsx                   home
│   ├── clima/                     página de previsão (page, loading, error)
│   └── api/
│       ├── cidades/route.ts       busca de cidades pelo nome
│       └── localizacao/route.ts   nome do lugar e clima a partir de coordenadas ou IP
├── components/
│   ├── layout/                    cabeçalho e rodapé
│   ├── motion/                    Sky (fundo), Reveal, AnimatedNumber, SetSky
│   ├── search/                    campo de busca
│   ├── ui/                        componentes genéricos
│   └── weather/                   blocos de previsão
├── hooks/
├── config/
└── lib/
    ├── sky/                       shader, renderizador WebGL e parâmetros de cada clima
    ├── weather/                   chamadas à API, tipos, formatação e códigos de clima
    └── geolocation.ts, last-location.ts, ...
```

Todas as chamadas externas ficam em `lib/weather/api.ts` e só rodam no servidor. Componentes de cliente importam de `lib/weather/format`, `codes`, `sky` e `types`, nunca do índice, para não levar o `api.ts` para o navegador.

## Céu em WebGL

`lib/sky/shader.ts` desenha tudo em um fragment shader: gradiente, sol e lua, estrelas, nuvens (ruído fractal com sombreamento fake), chuva, neve, neblina e relâmpagos. `lib/sky/params.ts` define as cores e intensidades de cada clima; ao trocar de página, os parâmetros são interpolados com GSAP.

Para manter leve:

- renderiza em resolução reduzida (teto de 400 mil pixels) e a 30 quadros por segundo (24 em telas de toque);
- pausa com a aba em segundo plano;
- aparelhos com pouca memória/CPU ou economia de dados (`data-lite`, definido no script do layout) usam só o degradê em CSS;
- com "reduzir movimento" ativo, desenha um quadro estático, sem chuva, neve ou relâmpagos.

## Localização

1. O script inline do layout já chama `getCurrentPosition` na home, antes da hidratação.
2. Se a posição exata passar de 1,2 s, `/api/localizacao?ip=1` devolve uma posição aproximada pelo IP ([ipwho.is](https://ipwho.is)). Se a permissão for negada, o IP não é usado.
3. O nome do lugar vem da [BigDataCloud](https://www.bigdatacloud.com), porque a Open-Meteo não faz geocodificação reversa.
4. As coordenadas são arredondadas (cerca de 1 km) antes de qualquer consulta, e o servidor não guarda nada. O último lugar fica no `localStorage` do próprio aparelho.

## Dados e cache

As funções de `api.ts` usam `"use cache"` com validade de 10 minutos e cada chamada externa tem prazo máximo. Os horários da Open-Meteo vêm no fuso do lugar, sem offset, e o app lê hora e data direto da string para não converter pelo fuso do servidor.

A página de previsão é guiada pela URL:

```
/clima?lat=-25.4284&lon=-49.2733&nome=Curitiba&regiao=Paraná&pais=Brasil&un=imperial
```

## Alagamentos

A página `/alagamentos` cruza quatro serviços, todos sem chave:

| O que | De onde |
| --- | --- |
| Pontos alagados | [CGE da Prefeitura de São Paulo](https://www.cgesp.org/v3/alagamentos.jsp) |
| Chuva e risco | Open-Meteo |
| Endereços e posição dos pontos | [Nominatim](https://nominatim.org) (OpenStreetMap) |
| Rota | [Valhalla](https://valhalla1.openstreetmap.de), servidor público da FOSSGIS |

Limites que vale conhecer:

- O CGE não tem API. `lib/floods/parse.ts` lê o HTML da página e falha se o formato mudar, para nunca mostrar "nenhum ponto" por engano. Antes de usar em produção, confira os termos de uso ou peça autorização ao CGE.
- O CGE informa rua e referência em texto. A posição no mapa é aproximada, e parte dos pontos fica só na lista.
- O risco é uma estimativa pela chuva, não um aviso oficial.
- Nominatim e Valhalla são gratuitos e de uso moderado. Com muito acesso, troque por um serviço próprio ou pago.

Posições já conhecidas ficam em `lib/floods/spots.json`. Para incluir pontos de outros dias:

```bash
node scripts/localizar-pontos.mts 16/12/2026
```

(O script precisa de Node.js 24.)

### Avisos com o site fechado

Sem configuração, os avisos chegam só com o site aberto. Para chegarem com ele fechado:

1. Copie `.env.example` para `.env.local` e preencha. As chaves saem de `npx web-push generate-vapid-keys`.
2. Na Vercel, crie um Redis na Upstash e informe o endereço e o token.
3. Faça algo chamar `/api/push/verificar` a cada poucos minutos. O workflow `.github/workflows/alertas.yml` faz isso quando `SITE_URL` e `CRON_SECRET` estão definidos no repositório.

## Previsão

- Qualidade do ar, modelos e rodadas anteriores vêm das APIs da Open-Meteo (`lib/weather/extras.ts`).
- As frases e avisos são calculados pelo app (`lib/weather/insights.ts`) e não são alertas oficiais.
- “Registrado ontem” é a análise do modelo, não a medição de uma estação.
- O radar é do [RainViewer](https://www.rainviewer.com): gratuito para uso pessoal, com zoom limitado e sem cobertura do Brasil inteiro.

## Relatos de usuários

Sem texto livre e sem foto: só a posição e se dá para passar. Somem em 2 horas, há um intervalo de 5 minutos por pessoa e a rota apenas avisa, sem tratar o relato como fato. Em desenvolvimento ficam em `.data/`; na Vercel precisam do Redis da Upstash (as mesmas variáveis dos avisos).

## Notícias

- Brasil e mundo: feeds da [Agência Brasil](https://agenciabrasil.ebc.com.br), de reprodução livre com crédito.
- Alagamentos por cidade: feed do Google Notícias, oferecido para uso pessoal e não comercial. Para uso comercial, troque por uma API de notícias com licença (`lib/news/feeds.ts`).

O app mostra só título, veículo, data e o link para a matéria.

## Licença dos dados

A Open-Meteo é gratuita para uso não comercial, com atribuição. O rodapé cita a fonte.
