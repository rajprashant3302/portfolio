"use client";
import { createContext, startTransition, useActionState, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { FormState } from "@/app/actions";

/** Unsaved work, kept in this browser until it reaches the server. */
type Draft = { at: number; base: string; values: Record<string, string>; once: string; title: string; path: string };
type Action = (prev: FormState, form: FormData) => Promise<FormState>;

const PREFIX = "draft:", CHANGED = "draftschange";
const read = (key: string): Draft | null => {
  try { const d = JSON.parse(localStorage.getItem(PREFIX + key) ?? "null"); return d && typeof d.values === "object" && typeof d.base === "string" ? d : null; } catch { return null; }
};
const drop = (key: string) => { try { localStorage.removeItem(PREFIX + key); } catch {} dispatchEvent(new Event(CHANGED)); };
const snap = (form: HTMLFormElement) => {
  const out: Record<string, string> = {};
  for (const [k, v] of new FormData(form)) if (typeof v === "string" && !/^[_$]/.test(k)) out[k] = v;
  return out;
};
const when = (at: number) => new Date(at).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const newOnce = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");

/** Values brought back from a draft; fields use them in place of the saved ones. */
export const Restored = createContext<Record<string, string> | null>(null);

/** Runs a server action without letting a lost connection take the page down. */
export function useSafeAction(action: Action, onOk?: (state: NonNullable<FormState>) => void) {
  return useActionState(async (prev: FormState, form: FormData): Promise<FormState> => {
    if (!navigator.onLine) return { error: "You're offline.", lost: true };
    try {
      const state = await action(prev, form);
      if (state?.ok) onOk?.(state);
      return state;
    } catch (e) {
      const digest = String((e as { digest?: unknown })?.digest ?? "");
      if (digest.startsWith("NEXT_")) {
        if (digest.includes("/admin/login")) sessionStorage.setItem("admin:return", location.pathname); // signed out meanwhile: come back here
        throw e;
      }
      if (digest || (e as Error)?.name === "UnrecognizedActionError") return { error: "That didn't save. Reload the page and try again." };
      return { error: "The connection dropped.", lost: true };
    }
  }, null);
}

export function ActionForm({ action, submit, resetOnOk, draft, children }: { action: Action; submit: string; resetOnOk?: boolean; draft?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLFormElement>(null), router = useRouter();
  const base = useRef(""), once = useRef(""), sent = useRef(""), done = useRef(false);
  const [found, setFound] = useState<{ draft: Draft; ask: boolean } | null>(null);
  const [restored, setRestored] = useState<Record<string, string> | null>(null);
  const [round, setRound] = useState(0); // changing it rebuilds the fields
  const [kept, setKept] = useState<"" | "kept" | "full">("");

  const [state, run, pending] = useSafeAction(action, (s) => {
    if (!draft) return;
    base.current = sent.current; setFound(null);
    if (s.go) { done.current = true; drop(draft); router.push(s.go); } else keep();
  });

  function keep(form = ref.current) {
    if (!draft || !form || done.current) return;
    const values = snap(form), now = JSON.stringify(values);
    if (now === base.current) { drop(draft); setKept(""); return; }
    const old = read(draft);
    if (old && JSON.stringify(old.values) === now && old.base === base.current) { setKept("kept"); return; }
    once.current ||= newOnce();
    const title = document.querySelector("main h1")?.textContent ?? "Unsaved work";
    const note: Draft = { at: Date.now(), base: base.current, values, once: once.current, title: values.title ? `${title}: ${values.title}` : title, path: location.pathname };
    try { localStorage.setItem(PREFIX + draft, JSON.stringify(note)); setKept("kept"); } catch { setKept("full"); }
  }

  useEffect(() => {
    const form = ref.current;
    if (!draft || !form) return;
    base.current = JSON.stringify(snap(form));
    const d = read(draft);
    if (d && JSON.stringify(d.values) !== base.current) {
      once.current = d.once;
      const ask = d.base !== base.current; // the saved version moved on in the meantime
      startTransition(() => { setFound({ draft: d, ask }); if (!ask) { setRestored(d.values); setRound((n) => n + 1); setKept("kept"); } });
    } else if (d) drop(draft);

    let timer = 0, live = false;
    const queue = () => { if (!live) return; clearTimeout(timer); timer = window.setTimeout(() => keep(form), 400); };
    const flush = () => { if (live && document.visibilityState === "hidden") { clearTimeout(timer); keep(form); } }; // phones close background tabs
    const watch = new MutationObserver(queue); // pictures, links and sections live in hidden inputs
    const start = window.setTimeout(() => { live = true; }, 300);
    watch.observe(form, { subtree: true, childList: true, attributes: true, attributeFilter: ["value"] });
    form.addEventListener("input", queue);
    document.addEventListener("visibilitychange", flush); addEventListener("pagehide", flush);
    return () => {
      if (live && timer) keep(form);
      clearTimeout(start); clearTimeout(timer); watch.disconnect(); form.removeEventListener("input", queue);
      document.removeEventListener("visibilitychange", flush); removeEventListener("pagehide", flush);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft]);

  useEffect(() => { if (state?.ok && resetOnOk) ref.current?.reset(); }, [state, resetOnOk]);

  // A save that was cut off is sent again once there is a connection. `_once` stops a second copy.
  useEffect(() => {
    if (!state?.lost || !draft) return;
    const again = () => ref.current?.requestSubmit();
    addEventListener("online", again);
    const t = setInterval(() => { if (navigator.onLine) again(); }, 6000);
    return () => { removeEventListener("online", again); clearInterval(t); };
  }, [state, draft]);

  const discard = () => { drop(draft!); once.current = ""; setFound(null); setRestored(null); setRound((n) => n + 1); setKept(""); };
  const use = () => { const d = found!.draft; setFound({ draft: d, ask: false }); setRestored(d.values); setRound((n) => n + 1); };
  const error = state?.lost && draft ? `${state.error} Your changes are safe on this device and will save when you're back.` : state?.lost ? `${state.error} Try again in a moment.` : state?.error;

  return (
    <form
      ref={ref} action={run} data-draft={draft}
      // Submitting by hand keeps what was typed when the server returns an error.
      onSubmit={(e) => {
        e.preventDefault();
        if (pending) return;
        const form = e.currentTarget, d = new FormData(form);
        keep(form);
        sent.current = JSON.stringify(snap(form));
        if (draft) { once.current ||= newOnce(); d.set("_once", once.current); }
        startTransition(() => run(d));
      }}
      className="grid gap-6"
    >
      {found && (
        <div className="notice" role="status">
          {found.ask
            ? <><p><strong>You have unsaved changes from {when(found.draft.at)}.</strong> This was also saved from somewhere else since then.</p><div className="flex flex-wrap gap-2"><button type="button" className="btn btn-main" onClick={use}>Use my changes</button><button type="button" className="btn" onClick={discard}>Discard them</button></div></>
            : <><p><strong>Picked up where you left off</strong>, {when(found.draft.at)}. Not saved yet.</p><button type="button" className="btn" onClick={discard}>Discard changes</button></>}
        </div>
      )}
      <Restored.Provider value={restored}>
        <div key={round} className="grid gap-6" inert={found?.ask}>{children}</div>
      </Restored.Provider>
      <div className={draft ? "savebar" : "flex flex-wrap items-center gap-4"}>
        <p role="status" aria-live="polite" className={error ? "font-semibold text-danger" : state?.ok && !kept ? "font-semibold text-good" : "text-soft"}>
          {pending ? "" : error ?? (kept === "full" ? "This device is out of space, so changes aren't being kept. Save soon." : kept ? "Not saved yet. Kept on this device." : state?.ok)}
        </p>
        <button disabled={pending || found?.ask} className="btn btn-main">{pending ? "Saving…" : submit}</button>
      </div>
    </form>
  );
}

const subscribeDrafts = (f: () => void) => { addEventListener(CHANGED, f); addEventListener("storage", f); return () => { removeEventListener(CHANGED, f); removeEventListener("storage", f); }; };
const listDrafts = () => { try { return JSON.stringify(Object.keys(localStorage).filter((k) => k.startsWith(PREFIX)).map((k) => k.slice(PREFIX.length)).sort()); } catch { return "[]"; } };

/** Everything this device still holds that never reached the site. */
export function Unfinished() {
  const keys: string[] = JSON.parse(useSyncExternalStore(subscribeDrafts, listDrafts, () => "[]"));
  const rows = keys.map((key) => ({ key, d: read(key) })).filter((r): r is { key: string; d: Draft } => !!r.d && /^\/admin\//.test(r.d.path)).sort((a, b) => b.d.at - a.d.at);
  if (!rows.length) return null;
  return (
    <section className="card grid gap-3">
      <h2>Continue where you left off</h2>
      <ul className="grid gap-3">
        {rows.map(({ key, d }) => (
          <li key={key} className="flex flex-wrap items-center gap-3">
            <p className="min-w-0 flex-1 basis-48 break-words"><strong>{d.title}</strong><br /><span className="text-soft">{when(d.at)}</span></p>
            <Link href={d.path} className="btn btn-main">Continue</Link>
            <button type="button" className="btn" onClick={() => drop(key)} aria-label={`Discard ${d.title}`}>Discard</button>
          </li>
        ))}
      </ul>
    </section>
  );
}

const subscribeNet = (f: () => void) => { addEventListener("online", f); addEventListener("offline", f); return () => { removeEventListener("online", f); removeEventListener("offline", f); }; };

/** Says when the connection is gone, and stops taps that would leave the page for an error screen. */
export function Connection() {
  const online = useSyncExternalStore(subscribeNet, () => navigator.onLine, () => true);
  const [tried, setTried] = useState(false);
  useEffect(() => { sessionStorage.removeItem("admin:return"); }, []);
  useEffect(() => {
    if (online) return;
    const stop = (e: Event) => { e.preventDefault(); e.stopPropagation(); setTried(true); };
    const click = (e: MouseEvent) => { const a = (e.target as Element).closest?.("a[href]"); if (a && !a.getAttribute("href")!.startsWith("#")) stop(e); };
    const submit = (e: Event) => { if (!(e.target as HTMLElement).dataset.draft) stop(e); };
    addEventListener("click", click, true); addEventListener("submit", submit, true);
    return () => { removeEventListener("click", click, true); removeEventListener("submit", submit, true); setTried(false); };
  }, [online]);
  return <p role="status" className="offline">{online ? "" : tried ? "That needs a connection. Stay here, your work is safe." : "You're offline. Keep writing, it's kept on this device."}</p>;
}

export const useRestored = () => useContext(Restored);
