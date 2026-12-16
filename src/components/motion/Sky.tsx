"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { calm, gradientCss, lerpParams, skyParams, type SkyParams } from "@/lib/sky/params";
import { createSkyRenderer, type SkyRenderer } from "@/lib/sky/renderer";
import { skyStore } from "@/lib/sky/store";
import { DEFAULT_SKY } from "@/lib/weather/sky";

const FRAME_MS_DESKTOP = 1000 / 30;
const FRAME_MS_TOUCH = 1000 / 24;

/** Céu em tela cheia (WebGL). Em aparelhos fracos ou sem WebGL, sobra só o degradê em CSS. */
export function Sky() {
  const sky = useSyncExternalStore(skyStore.subscribe, skyStore.get, skyStore.getServerSnapshot);
  const rootRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<SkyRenderer | null>(null);
  const reducedRef = useRef(false);
  const paramsRef = useRef<SkyParams>(skyParams(DEFAULT_SKY));
  const appliedRef = useRef(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || document.documentElement.dataset.lite === "1") return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    reducedRef.current = reduced;
    const touch = window.matchMedia("(pointer: coarse)").matches;
    const frameMs = touch ? FRAME_MS_TOUCH : FRAME_MS_DESKTOP;

    const canvas = document.createElement("canvas");
    canvas.className = "absolute inset-0 size-full opacity-0 transition-opacity duration-1000";
    host.appendChild(canvas);

    let renderer: SkyRenderer;
    try {
      renderer = createSkyRenderer(canvas);
    } catch {
      canvas.remove();
      return;
    }
    rendererRef.current = renderer;

    let raf = 0;
    let last = 0;
    let resizeTimer = 0;
    const origin = performance.now();
    const now = () => (performance.now() - origin) / 1000;

    const drawStill = () => {
      if (reduced) renderer.render(0);
    };

    const fit = () => {
      renderer.resize(window.innerWidth, window.innerHeight, window.devicePixelRatio);
      drawStill();
    };

    const onScroll = () => {
      renderer.setScroll(window.scrollY / window.innerHeight);
      drawStill();
    };

    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(fit, 150);
    };

    const frame = (time: number) => {
      raf = requestAnimationFrame(frame);
      if (time - last < frameMs) return;
      last = time;
      renderer.render(now());
    };

    const start = () => {
      if (!raf && !reduced && !document.hidden) raf = requestAnimationFrame(frame);
    };

    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    const onVisibility = () => (document.hidden ? stop() : start());

    renderer.setParams(reduced ? calm(paramsRef.current) : paramsRef.current);
    renderer.setScroll(window.scrollY / window.innerHeight);
    fit();
    renderer.render(now());
    requestAnimationFrame(() => canvas.classList.replace("opacity-0", "opacity-100"));
    start();

    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      stop();
      window.clearTimeout(resizeTimer);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVisibility);
      rendererRef.current = null;
      renderer.dispose();
      canvas.remove();
    };
  }, []);

  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;

      const target = skyParams(sky);
      const show = (params: SkyParams) => {
        paramsRef.current = params;
        root.style.background = gradientCss(params);
        const renderer = rendererRef.current;
        if (!renderer) return;
        renderer.setParams(reducedRef.current ? calm(params) : params);
        if (reducedRef.current) renderer.render(0);
      };

      const instant =
        !appliedRef.current ||
        document.documentElement.dataset.lite === "1" ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      appliedRef.current = true;

      if (instant) {
        show(target);
        return;
      }

      const from = paramsRef.current;
      const progress = { t: 0 };
      gsap.to(progress, {
        t: 1,
        duration: 1.8,
        ease: "power2.inOut",
        onUpdate: () => show(lerpParams(from, target, progress.t)),
      });
    },
    { dependencies: [sky], scope: rootRef },
  );

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      style={{ background: gradientCss(skyParams(DEFAULT_SKY)) }}
    >
      <div ref={hostRef} className="absolute inset-0" />
      <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/10" />
    </div>
  );
}
