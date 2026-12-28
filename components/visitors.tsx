"use client";
import { useState } from "react";
import { addDays, showDay } from "@/lib/planner";

type Row = { day: string; kind: string; key: string; count: number };

export function Visitors({ rows, last, names }: { rows: Row[]; last: string; names: Record<string, string> }) {
  const [span, setSpan] = useState(30), [at, setAt] = useState<number | null>(null);
  const days = Array.from({ length: span }, (_, i) => addDays(last, i - span + 1)), first = days[0];
  const mine = rows.filter((r) => r.day >= first);
  const sum = (kind: string) => mine.reduce((n, r) => n + (r.kind === kind ? r.count : 0), 0);
  const top = (kind: string) => Object.entries(mine.filter((r) => r.kind === kind).reduce<Record<string, number>>((o, r) => ({ ...o, [r.key]: (o[r.key] ?? 0) + r.count }), {})).sort((a, b) => b[1] - a[1]).slice(0, 10);
  const perDay = days.map((d) => mine.find((r) => r.day === d && r.kind === "visitor")?.count ?? 0);
  const step = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 5000].find((s) => s * 2 >= Math.max(...perDay)) ?? 10000, max = step * 2;
  const list = (title: string, items: [string, number][], name: (k: string) => string) => (
    <section className="card grid content-start gap-3"><h2>{title}</h2>
      {items.length ? <ol className="ranks">{items.map(([k, n]) => <li key={k}><span className="min-w-0 break-words">{name(k)}</span><b>{n}</b></li>)}</ol> : <p className="text-soft">Nothing yet</p>}
    </section>
  );
  return (
    <div className="grid gap-4">
      <div className="jump" role="group" aria-label="Period">{[7, 30, 90].map((n) => <button key={n} type="button" aria-pressed={span === n} onClick={() => { setSpan(n); setAt(null); }}>{n} days</button>)}</div>
      <dl className="figures">{[["Visitors", sum("visitor")], ["Pages opened", sum("view")], ["Resume opened", sum("resume")]].map(([k, n]) => <div key={k} className="card"><dt>{k}</dt><dd>{n.toLocaleString("en")}</dd></div>)}</dl>
      <section className="card grid gap-3">
        <h2>Visitors each day</h2>
        <p className="min-h-6" role="status">{at === null ? <span className="text-soft">Point at a bar, or tap it, to see that day.</span> : <><b>{perDay[at]}</b> <span className="text-soft">on {showDay(days[at])}</span></>}</p>
        <div className="plot">
          {[max, step, 0].map((n) => <span key={n} className="tickline" style={{ bottom: `${(n / max) * 100}%` }}><i>{n}</i></span>)}
          <div className="bars" onPointerLeave={(e) => { if (e.pointerType === "mouse") setAt(null); }}>
            {perDay.map((n, i) => <button key={days[i]} type="button" tabIndex={i === (at ?? span - 1) ? 0 : -1} aria-label={`${showDay(days[i])}: ${n} visitors`} data-on={at === i || undefined} onPointerEnter={() => setAt(i)} onFocus={() => setAt(i)} onClick={() => setAt(i)}
              onKeyDown={(e) => { const to = i + (e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0); if (to !== i) (e.currentTarget.parentElement!.children[to] as HTMLElement | undefined)?.focus(); }}><i style={{ height: `${(n / max) * 100}%` }} /></button>)}
          </div>
        </div>
        <p className="flex justify-between pl-9 text-sm text-soft"><span>{showDay(first, { day: "numeric", month: "short" })}</span><span>Today</span></p>
        <details><summary className="back cursor-pointer">Show as a table</summary><table className="mt-2 w-full"><thead><tr className="text-left"><th>Day</th><th className="text-right">Visitors</th></tr></thead><tbody>{days.map((d, i) => <tr key={d} className="border-t border-line"><td className="py-1">{showDay(d)}</td><td className="text-right">{perDay[i]}</td></tr>).reverse()}</tbody></table></details>
      </section>
      <div className="grid gap-4 sm:grid-cols-2">
        {list("Most opened pages", top("view"), (k) => names[k] ?? k)}
        {list("Where people came from", top("from"), (k) => (k === "direct" ? "Typed in, or an app that doesn't say" : k))}
      </div>
      <p className="text-sm text-soft">Your own visits while signed in and most bots aren&apos;t counted. One person on two devices counts twice.</p>
    </div>
  );
}
