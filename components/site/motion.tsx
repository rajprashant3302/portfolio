"use client";
import { useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);

/** All page motion, driven by data attributes so the pages stay plain markup. */
export function Motion({ children, watch }: { children: React.ReactNode; watch: string }) {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    const mm = gsap.matchMedia();

    // Work: the view stays put while the panels slide past. The section is made taller by
    // exactly the distance they travel, so nothing below needs to know about it.
    mm.add("(prefers-reduced-motion: no-preference) and (min-width: 900px) and (min-height: 640px)", () => {
      const work = root.current!.querySelector<HTMLElement>("[data-work]"), track = work?.querySelector<HTMLElement>("[data-track]");
      if (!work || !track) return;
      work.classList.add("slide");
      // Too much text for this screen height: leave the panels stacked so nothing is cut off.
      const view = track.parentElement!.parentElement!, pad = getComputedStyle(view);
      const needs = [...view.children].reduce((h, el) => h + (el as HTMLElement).offsetHeight + parseFloat(getComputedStyle(el).marginBottom), parseFloat(pad.paddingTop) + parseFloat(pad.paddingBottom));
      if (needs > innerHeight + 2) { work.classList.remove("slide"); return; }
      const distance = () => Math.max(0, track.scrollWidth - track.parentElement!.clientWidth);
      const measure = () => { work.style.height = `${innerHeight + distance() * 1.15}px`; };
      measure();
      ScrollTrigger.addEventListener("refreshInit", measure);
      gsap.to(track, { x: () => -distance(), ease: "none", scrollTrigger: { trigger: work, start: "top top", end: "bottom bottom", scrub: 0.5, invalidateOnRefresh: true } });
      return () => { ScrollTrigger.removeEventListener("refreshInit", measure); work.classList.remove("slide"); work.style.height = ""; };
    });

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      // Headings: letters stand up like blocks.
      gsap.utils.toArray<HTMLElement>("[data-split]").forEach((el) => {
        SplitText.create(el, {
          type: "words,chars", autoSplit: true,
          onSplit: (s) => gsap.from(s.chars, {
            rotationX: -95, yPercent: 55, opacity: 0, transformOrigin: "50% 100% -20px", transformPerspective: 700,
            duration: 0.9, ease: "back.out(1.5)", stagger: { amount: 0.4 },
            scrollTrigger: el.dataset.split === "now" ? undefined : { trigger: el, start: "top 86%", once: true },
          }),
        });
      });
      gsap.from("[data-in]", { y: 36, opacity: 0, duration: 0.9, delay: 0.5, ease: "power3.out", stagger: 0.1 });

      // Logo tiles flip up row by row.
      gsap.utils.toArray<HTMLElement>("[data-tiles]").forEach((box) => gsap.from(box.children, {
        rotationX: -110, z: -160, opacity: 0, transformOrigin: "50% 0%", transformPerspective: 800,
        duration: 0.8, ease: "back.out(1.4)", stagger: 0.05, scrollTrigger: { trigger: box, start: "top 86%", once: true },
      }));
      gsap.utils.toArray<HTMLElement>("[data-row]").forEach((row) => gsap.from(row, {
        rotationX: -38, y: 60, opacity: 0, transformOrigin: "50% 0%", transformPerspective: 1100, duration: 0.9, ease: "power3.out",
        scrollTrigger: { trigger: row, start: "top 90%", once: true },
      }));

      // Titles under the name flip like a departure board.
      const roles = gsap.utils.toArray<HTMLElement>("[data-roles] > span");
      if (roles.length > 1) {
        gsap.set(roles, { transformPerspective: 600, transformOrigin: "50% 50% -18px" });
        gsap.set(roles.slice(1), { rotationX: -100, autoAlpha: 0 });
        const tl = gsap.timeline({ repeat: -1, delay: 1.6 });
        roles.forEach((el, i) => {
          const next = roles[(i + 1) % roles.length];
          tl.to(el, { rotationX: 100, autoAlpha: 0, duration: 0.5, ease: "power2.in" }, "+=1.9")
            .fromTo(next, { rotationX: -100, autoAlpha: 0 }, { rotationX: 0, autoAlpha: 1, duration: 0.6, ease: "back.out(1.6)" }, "<0.3");
        });
      }

      // Pictures lean toward the pointer.
      const off = gsap.utils.toArray<HTMLElement>("[data-tilt]").map((el) => {
        gsap.set(el, { transformPerspective: 1000 });
        const rx = gsap.quickTo(el, "rotationX", { duration: 0.5, ease: "power3" }), ry = gsap.quickTo(el, "rotationY", { duration: 0.5, ease: "power3" });
        const move = (e: PointerEvent) => {
          if (e.pointerType !== "mouse") return;
          const b = el.getBoundingClientRect();
          ry(((e.clientX - b.left) / b.width - 0.5) * 13); rx((0.5 - (e.clientY - b.top) / b.height) * 13);
        };
        const out = () => { rx(0); ry(0); };
        el.addEventListener("pointermove", move); el.addEventListener("pointerleave", out);
        return () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", out); };
      });
      return () => off.forEach((f) => f());
    });

    // The line beside a career fills as you read down it, and each stop lights up.
    gsap.utils.toArray<HTMLElement>("[data-line]").forEach((line) => {
      gsap.fromTo(line.querySelector("i"), { scaleY: 0 }, { scaleY: 1, ease: "none", scrollTrigger: { trigger: line, start: "top 62%", end: "bottom 62%", scrub: 0.4 } });
      line.querySelectorAll(":scope > li").forEach((li) => ScrollTrigger.create({ trigger: li, start: "top 62%", onEnter: () => li.classList.add("lit"), onLeaveBack: () => li.classList.remove("lit") }));
    });

    // The number on screen lights up its line in the list.
    gsap.utils.toArray<HTMLElement>("[data-step]").forEach((step) => ScrollTrigger.create({
      trigger: step, start: "top 55%", end: "bottom 55%",
      toggleClass: { targets: `#stat-${step.dataset.step}`, className: "on" },
    }));
  }, { scope: root, dependencies: [watch], revertOnUpdate: true });
  return <div ref={root}>{children}</div>;
}
