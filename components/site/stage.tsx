"use client";
import { useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/** A CSS colour as #rrggbb, whatever syntax it was written in. */
function hex(css: string) {
  const g = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d")!;
  g.fillStyle = css; g.fillRect(0, 0, 1, 1);
  return `#${[...g.getImageData(0, 0, 1, 1).data].slice(0, 3).map((n) => n.toString(16).padStart(2, "0")).join("")}`;
}

/** Fixed canvas behind the page. Every [data-scene] element is one shape; scroll moves between them. */
export function Stage({ watch }: { watch: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const probe = useRef<HTMLSpanElement>(null);
  const tones = useRef<HTMLSpanElement>(null);

  useGSAP((_ctx, contextSafe) => {
    const els = gsap.utils.toArray<HTMLElement>("[data-scene]");
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let gone = false, stop = () => {};

    // The page takes on the colour of the section being read.
    const site = canvas.current!.closest<HTMLElement>(".site")!;
    const rooms = gsap.utils.toArray<HTMLElement>("section[data-tone]");
    const enter = () => { // measured live, because the work section changes height
      const here = rooms.findLast((el) => el.getBoundingClientRect().top < innerHeight * 0.55) ?? rooms[0];
      if (here && site.dataset.room !== here.dataset.tone) site.dataset.room = here.dataset.tone;
    };
    enter(); addEventListener("scroll", enter, { passive: true });

    const start = contextSafe!(async () => {
      const family = getComputedStyle(document.documentElement).getPropertyValue("--font-display");
      const [{ createScene }] = await Promise.all([import("./scene"), document.fonts.load(`400 40px ${family}`).catch(() => {})]);
      if (gone) return;
      let world: ReturnType<typeof createScene>;
      try { world = createScene(canvas.current!, els.map((el) => el.dataset.scene!), els.map((el) => el.dataset.tone ?? "main"), family, document.querySelector<HTMLElement>("[data-anchor]")); } catch { return; } // no WebGL: the page still reads fine

      const paint = () => {
        const s = getComputedStyle(probe.current!);
        const page = hex(getComputedStyle(site).backgroundColor);
        const list = Object.fromEntries([...tones.current!.children].map((el) => [(el as HTMLElement).dataset.tone!, hex(getComputedStyle(el).color)]));
        world.colours(list, hex(s.backgroundColor), parseInt(page.slice(1, 3), 16) < 128);
      };
      world.resize(); paint();

      const state = { intro: calm ? 1 : 0, scroll: 0 };
      const progress = els.map(() => 0);
      const triggers = els.slice(1).map((el, i) => ScrollTrigger.create({
        trigger: el, start: "top 85%", end: "top 35%",
        onUpdate: (t) => aim(i, t.progress), onRefresh: (t) => aim(i, t.progress),
      }));
      function aim(i: number, v: number) {
        progress[i] = v;
        const scroll = progress.reduce((a, b) => a + b, 0);
        if (calm) state.scroll = Math.round(scroll);
        else gsap.to(state, { scroll, duration: 0.7, ease: "power2.out", overwrite: "auto" });
      }
      const intro = gsap.to(state, { intro: 1, duration: calm ? 0 : 2.4, delay: 0.1, ease: "power2.inOut" });
      const frame = (time: number) => world.render(state.intro + state.scroll, calm ? 0 : time);
      gsap.ticker.add(frame);

      const move = (e: PointerEvent) => { if (e.pointerType === "mouse" && !calm) world.pointer.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2); };
      const leave = () => world.pointer.set(9, 9);
      let width = innerWidth, height = innerHeight;
      const resize = () => { // phone toolbars change the height a little on scroll: ignore that
        if (innerWidth === width && Math.abs(innerHeight - height) < 160) return;
        width = innerWidth; height = innerHeight; world.resize();
      };
      const system = matchMedia("(prefers-color-scheme: dark)");
      addEventListener("pointermove", move, { passive: true });
      document.documentElement.addEventListener("pointerleave", leave);
      addEventListener("resize", resize); addEventListener("themechange", paint); system.addEventListener("change", paint);
      stop = () => {
        gsap.ticker.remove(frame); intro.kill(); gsap.killTweensOf(state); triggers.forEach((t) => t.kill());
        removeEventListener("pointermove", move); document.documentElement.removeEventListener("pointerleave", leave);
        removeEventListener("resize", resize); removeEventListener("themechange", paint); system.removeEventListener("change", paint);
        world.dispose();
      };
    });
    start();
    return () => { gone = true; stop(); removeEventListener("scroll", enter); delete site.dataset.room; };
  }, { dependencies: [watch], revertOnUpdate: true });

  return <div className="stage" aria-hidden><canvas key={watch} ref={canvas} /><span ref={probe} className="probe" /><span ref={tones} className="probe">{["main", "rose", "blue", "spark"].map((t) => <i key={t} data-tone={t} />)}</span></div>;
}
