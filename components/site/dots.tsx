"use client";
import { useEffect, useRef } from "react";

type Dot = { x: number; y: number; vx: number; vy: number; r: number; spark: boolean };

/** Drifting dots that link up around the pointer, in the site's own colours. */
export function Dots() {
  const ref = useRef<HTMLCanvasElement>(null), probe = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const cv = ref.current!, g = cv.getContext("2d")!;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const system = matchMedia("(prefers-color-scheme: dark)");
    let w = 0, h = 0, link = 0, reach = 0, dots: Dot[] = [], main = "", spark = "", raf = 0, last = 0;
    const mouse = { x: 0, y: 0 };

    const colours = () => {
      const s = getComputedStyle(probe.current!);
      main = s.color; spark = s.backgroundColor;
      if (calm) draw(0);
    };
    const size = () => {
      const r = Math.min(devicePixelRatio, 2);
      w = innerWidth; h = innerHeight;
      cv.width = w * r; cv.height = h * r; g.setTransform(r, 0, 0, r, 0, 0);
      const n = w > 1300 ? 480 : w > 1100 ? 400 : w > 800 ? 240 : w > 600 ? 160 : 90;
      link = w > 1100 ? 64 : 0; reach = w > 1100 ? 280 : 0; // lines only where there is a mouse and room
      mouse.x = w * 0.7; mouse.y = h * 0.35;
      dots = Array.from({ length: n }, (_, i) => ({
        x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 0.9, vy: (Math.random() - 0.5) * 0.9,
        r: 0.6 + Math.random() * 1.5, spark: i % 5 === 0,
      }));
      if (calm) draw(0);
    };
    function draw(step: number) {
      g.clearRect(0, 0, w, h);
      const near: Dot[] = [];
      for (const d of dots) {
        d.x += d.vx * step; d.y += d.vy * step;
        if (d.x < 0 || d.x > w) { d.vx *= -1; d.x = Math.min(w, Math.max(0, d.x)); }
        if (d.y < 0 || d.y > h) { d.vy *= -1; d.y = Math.min(h, Math.max(0, d.y)); }
        const far = Math.hypot(d.x - mouse.x, d.y - mouse.y);
        if (far < reach) near.push(d);
        g.globalAlpha = Math.max(0.12, 1 - far / (w / 1.7));
        g.fillStyle = d.spark ? spark : main;
        g.beginPath(); g.arc(d.x, d.y, d.r, 0, 6.2832); g.fill();
      }
      g.strokeStyle = main; g.lineWidth = 0.6;
      for (let i = 0; i < near.length; i++) for (let j = i + 1; j < near.length; j++) {
        const a = near[i], b = near[j];
        if (Math.abs(a.x - b.x) > link || Math.abs(a.y - b.y) > link) continue;
        g.globalAlpha = Math.max(0, 0.75 - Math.hypot(a.x - mouse.x, a.y - mouse.y) / reach * 0.75);
        g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
      }
    }
    const tick = (t: number) => { draw(Math.min((t - last) / 33, 2)); last = t; raf = requestAnimationFrame(tick); };
    const move = (e: PointerEvent) => { mouse.x = e.clientX; mouse.y = e.clientY; };
    const resize = () => { if (innerWidth !== w || Math.abs(innerHeight - h) > 160) size(); };

    size(); colours();
    if (!calm) { last = performance.now(); raf = requestAnimationFrame(tick); addEventListener("pointermove", move, { passive: true }); }
    addEventListener("resize", resize); addEventListener("themechange", colours); system.addEventListener("change", colours);
    return () => {
      cancelAnimationFrame(raf); removeEventListener("pointermove", move); removeEventListener("resize", resize);
      removeEventListener("themechange", colours); system.removeEventListener("change", colours);
    };
  }, []);
  return <div className="dots" aria-hidden><canvas ref={ref} /><span ref={probe} className="probe" /></div>;
}
