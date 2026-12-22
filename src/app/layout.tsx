import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Instrument_Sans } from "next/font/google";
import { WeatherWatcher } from "@/components/favorites/WeatherWatcher";
import { FloodWatcher } from "@/components/floods/FloodWatcher";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { SiteAnalytics } from "@/components/layout/SiteAnalytics";
import { Sky } from "@/components/motion/Sky";
import { siteConfig } from "@/config/site";
import "./globals.css";

const instrument = Instrument_Sans({
  variable: "--font-instrument",
  subsets: ["latin"],
});

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: `${siteConfig.name} | Previsão do tempo no mundo todo`,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
};

export const viewport: Viewport = {
  themeColor: "#072a3a",
  colorScheme: "dark",
};

// Roda antes da hidratação: marca aparelhos fracos (data-lite) e, na home, já pede a posição.
// Os parâmetros do pedido são os mesmos de POSITION_OPTIONS (lib/geolocation.ts).
const EARLY_SCRIPT = `(function(){try{var d=document.documentElement,n=navigator,c=n.connection;if((n.deviceMemory&&n.deviceMemory<=2)||(n.hardwareConcurrency&&n.hardwareConcurrency<=2)||(c&&c.saveData))d.dataset.lite="1";if(location.pathname==="/"&&n.geolocation){var p=new Promise(function(ok,no){n.geolocation.getCurrentPosition(ok,no,{enableHighAccuracy:false,timeout:12000,maximumAge:3600000})});p.catch(function(){});window.__geo=p}}catch(e){}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`${instrument.variable} ${bricolage.variable} h-full`}
      suppressHydrationWarning
    >
      <body className="flex min-h-full flex-col">
        <script dangerouslySetInnerHTML={{ __html: EARLY_SCRIPT }} />
        {/* sem JavaScript os elementos de entrada precisam continuar visíveis */}
        <noscript>
          <style>{`[data-reveal]{opacity:1!important}`}</style>
        </noscript>
        <Sky />
        <Header />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-10 pt-8 sm:px-6 sm:pt-12">
          {children}
        </main>
        <Footer />
        <FloodWatcher />
        <WeatherWatcher />
        <SiteAnalytics />
      </body>
    </html>
  );
}
