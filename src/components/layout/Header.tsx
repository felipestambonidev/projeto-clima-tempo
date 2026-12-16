import Link from "next/link";
import { Suspense } from "react";
import { UnitToggle } from "@/components/weather/UnitToggle";
import { LogoMark } from "./Logo";
import { siteConfig } from "@/config/site";

export function Header() {
  return (
    <header className="sticky top-3 z-30 mx-auto w-full max-w-6xl px-4 sm:px-6">
      <div className="glass flex items-center justify-between rounded-full py-2 pl-5 pr-2">
        <Link href="/" className="font-display flex items-center gap-2.5 text-lg font-semibold tracking-tight">
          <LogoMark className="size-8" />
          {siteConfig.name}
        </Link>
        <Suspense fallback={<div className="glass-soft h-11 w-24 rounded-full" />}>
          <UnitToggle />
        </Suspense>
      </div>
    </header>
  );
}
