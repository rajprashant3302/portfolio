"use client";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/** Blocks in the middle of the screen from the click on a link until its page is here. */
export function PageLoading() {
  const path = usePathname();
  return <Waiting key={path} path={path} />; // a new page starts fresh, which hides it
}

function Waiting({ path }: { path: string }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const click = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      const to = new URL(a.href, location.href);
      if (to.origin !== location.origin || to.pathname === path || /^\/(api|resume)(\/|$)/.test(to.pathname)) return; // elsewhere, same page or a file
      setOn(true);
      clearTimeout(timer);
      timer = setTimeout(() => setOn(false), 20_000); // never stuck if the page doesn't come
    };
    document.addEventListener("click", click, true); // before Next's own handler
    return () => { document.removeEventListener("click", click, true); clearTimeout(timer); };
  }, [path]);
  return <div role="status" className="loading">{on && <div><i /><i /><i /><span>Loading</span></div>}</div>;
}
