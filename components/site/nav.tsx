"use client";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

export function Nav({ name, links }: { name: string; links: { href: string; label: string }[] }) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape" && button.current?.ariaExpanded === "true") { setOpen(false); button.current.focus(); } };
    const wide = matchMedia("(min-width: 900px)"), shut = () => setOpen(false); // turned sideways: the links are in the bar again
    addEventListener("keydown", esc); wide.addEventListener("change", shut);
    return () => { removeEventListener("keydown", esc); wide.removeEventListener("change", shut); };
  }, []);
  useEffect(() => {
    if (!open) return;
    document.documentElement.style.overflow = "hidden"; // the page behind stays put
    return () => { document.documentElement.style.overflow = ""; };
  }, [open]);
  return (
    <header className="nav">
      <Link href="/" className="nav-name">{name}</Link>
      <nav id="menu" aria-label="Main" className={open ? "open" : ""}>
        {links.map((l) => <Link key={l.href} href={l.href} onClick={() => setOpen(false)}>{l.label}</Link>)}
      </nav>
      <ThemeButton />
      <button ref={button} className="nav-menu" aria-expanded={open} aria-controls="menu" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}>
        <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden><path d="M3 6h18" /><path d="M3 12h18" /><path d="M3 18h18" /></svg>
      </button>
    </header>
  );
}

type Theme = "light" | "dark";
const system = () => matchMedia("(prefers-color-scheme: dark)");
/** The visitor's own choice, or whatever their device uses until they make one. */
const read = (): Theme => { const t = document.documentElement.dataset.theme; return t === "light" || t === "dark" ? t : system().matches ? "dark" : "light"; };
const subscribe = (f: () => void) => {
  const s = system();
  addEventListener("themechange", f); s.addEventListener("change", f);
  return () => { removeEventListener("themechange", f); s.removeEventListener("change", f); };
};

function ThemeButton() {
  const theme = useSyncExternalStore(subscribe, read, () => null); // the server can't know the device's theme
  const other: Theme = theme === "dark" ? "light" : "dark";
  function flip() {
    document.documentElement.dataset.theme = other;
    try { localStorage.theme = other; } catch {}
    dispatchEvent(new Event("themechange"));
  }
  return (
    <button className="theme" onClick={flip} aria-label={`Switch to ${other} theme`} title={`Switch to ${other} theme`}>
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        {theme === "light" && <><circle cx="12" cy="12" r="4.2" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4" /></>}
        {theme === "dark" && <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />}
      </svg>
      <span>{theme}</span>
    </button>
  );
}
