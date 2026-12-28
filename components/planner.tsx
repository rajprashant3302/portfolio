"use client";
import Link from "next/link";
import { startTransition, useOptimistic, useState, useSyncExternalStore } from "react";
import { addDays, agenda, applyTick, away, describe, DAYS, missed, planner, showDay, showTime, weekday, type Entry, type PlannerData, type PlanKind, type Tick, type TrackItem } from "@/lib/planner";
import { deletePlan, savePlan, setStatus, tick } from "@/app/admin/planner-actions";
import { ConfirmDelete } from "./admin-form";

const two = (n: number) => String(n).padStart(2, "0");
const subscribe = (f: () => void) => { const t = setInterval(f, 20_000); document.addEventListener("visibilitychange", f); return () => { clearInterval(t); document.removeEventListener("visibilitychange", f); }; };
/** The device's own clock, "2026-12-30 18:05". Empty while the page is still on the server. */
const useNow = () => useSyncExternalStore(subscribe, () => { const d = new Date(); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`; }, () => "");

/** Runs a change straight away on screen; if it can't be saved it goes back and says so. */
function useSave() {
  const [problem, setProblem] = useState("");
  const save = (show: () => void, send: () => Promise<unknown>) => startTransition(async () => {
    show(); setProblem("");
    try { if (!navigator.onLine) throw new Error(); await send(); } catch (e) {
      if (String((e as { digest?: unknown })?.digest ?? "").startsWith("NEXT_")) throw e;
      startTransition(() => setProblem("That didn't save. Check your connection and try again."));
    }
  });
  return { problem, save };
}
function useTicks(saved: PlannerData) {
  const [data, show] = useOptimistic(saved, applyTick);
  const { problem, save } = useSave();
  return { data, problem, mark: (t: Tick) => save(() => show(t), () => tick(t)) };
}
const Problem = ({ text }: { text: string }) => <p role="alert" className="font-semibold text-danger empty:hidden">{text}</p>;

function Row({ e, mark, tag }: { e: Entry; mark: (t: Tick) => void; tag?: string }) {
  return (
    <li className="entry" data-kind={e.kind} data-done={e.done || undefined}>
      <p className="when">{e.time ? showTime(e.time) : "Any time"}{e.end && <span>{showTime(e.end)}</span>}</p>
      <div className="min-w-0">
        <Link href={`/admin/${e.kind}/${e.id}`} className="font-bold break-words hover:underline">{e.title}</Link>{tag && <span className="chip ml-2">{tag}</span>}
        {e.note && <p className="line-clamp-2 break-words text-soft">{e.note}</p>}
        {e.url && <a href={e.url} target="_blank" rel="noreferrer" className="back">Open link</a>}
      </div>
      {e.tick && <button type="button" className="check" aria-pressed={e.done} aria-label={`${e.title} done`} onClick={() => mark({ kind: e.kind, id: e.id, dates: [e.date], step: e.step, to: e.done ? "open" : "done" })}><svg viewBox="0 0 24 24" aria-hidden><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></button>}
    </li>
  );
}

function QuickAdd({ day, pickDay }: { day: string; pickDay?: boolean }) {
  const blank = { title: "", time: "", date: "", mode: "once" };
  const [v, setV] = useState(blank), [once, setOnce] = useState(""), [busy, setBusy] = useState(false), [note, setNote] = useState<{ bad?: boolean; text: string }>({ text: "" });
  const date = (pickDay && v.date) || day;
  function add(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !v.title.trim()) return;
    const key = once || Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
    setOnce(key); setBusy(true); setNote({ text: "" });
    startTransition(async () => {
      let result: { bad?: boolean; text: string };
      try {
        if (!navigator.onLine) throw new Error();
        const f = new FormData();
        for (const [k, x] of Object.entries({ _kind: "schedule", _once: key, title: v.title, time: v.time, repeat: JSON.stringify({ mode: v.mode, date, days: v.mode === "weekly" ? [weekday(date)] : [], until: "" }) })) f.set(k, x);
        const s = await savePlan(null, f);
        result = s?.error ? { bad: true, text: s.error } : { text: `Added for ${showDay(date)}.` };
      } catch (err) {
        if (String((err as { digest?: unknown })?.digest ?? "").startsWith("NEXT_")) throw err;
        result = { bad: true, text: "That didn't save. Your text is still here, so try again when you're back online." };
      }
      startTransition(() => { setBusy(false); setNote(result); if (!result.bad) { setV(blank); setOnce(""); } });
    });
  }
  return (
    <form onSubmit={add} data-draft="quick" className="quick">
      <input className="input wide" aria-label="Add to your schedule" placeholder={pickDay ? "Add to your schedule" : `Add to ${showDay(day)}`} maxLength={120} required value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} />
      {pickDay && <input className="input" type="date" aria-label="Date" value={date} onChange={(e) => setV({ ...v, date: e.target.value })} />}
      <input className="input" type="time" aria-label="Time" value={v.time} onChange={(e) => setV({ ...v, time: e.target.value })} />
      <select className="input" aria-label="Repeat" value={v.mode} onChange={(e) => setV({ ...v, mode: e.target.value })}>
        <option value="once">Just once</option><option value="daily">Every day</option><option value="weekly">Every {DAYS[weekday(date)]}</option>
      </select>
      <button className="btn btn-main" disabled={busy}>{busy ? "Adding…" : "Add"}</button>
      <p role="status" className={`wide empty:hidden ${note.bad ? "font-semibold text-danger" : "text-good"}`}>{note.text}</p>
    </form>
  );
}

/** The top of the overview: today, what was missed, what is next. */
export function Today({ saved }: { saved: PlannerData }) {
  const { data, problem, mark } = useTicks(saved), now = useNow();
  if (!now) return <div className="min-h-[34rem]" aria-busy="true" />;
  const [today, clock] = now.split(" ");
  const list = agenda(data, today, today), late = missed(data, today);
  const soon = agenda(data, addDays(today, 1), addDays(today, 30)).filter((e) => e.dated && !e.done).slice(0, 6);
  const next = list.find((e) => !e.done && e.time > clock)?.key, left = list.filter((e) => e.tick && !e.done).length;
  return (
    <div className="board">
      <section className="card grid content-start gap-4" aria-labelledby="t-today">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4"><h2 id="t-today" className="big">{showDay(today, { weekday: "long", day: "numeric", month: "long" })}</h2><p className="text-soft">{list.length === 0 ? "" : left ? `${left} to do` : "All done"}</p></div>
        <Problem text={problem} />
        {list.length ? <ul>{list.map((e) => <Row key={e.key} e={e} mark={mark} tag={e.done ? undefined : e.time && e.time <= clock && e.end > clock ? "Now" : e.key === next ? "Next" : undefined} />)}</ul> : <p className="text-soft">Nothing planned today. Add something below, or set up what repeats each week in <Link href="/admin/schedule/new" className="underline">your schedule</Link>.</p>}
        <QuickAdd day={today} pickDay />
      </section>
      <div className="grid content-start gap-4">
        {late.length > 0 && (
          <section className="card catch grid gap-3" aria-labelledby="t-late">
            <h2 id="t-late">Catch up</h2>
            <ul className="grid gap-4">
              {late.map((e) => (
                <li key={e.key} className="grid gap-2">
                  <p><Link href={`/admin/${e.kind}/${e.id}`} className="font-bold break-words hover:underline">{e.title}</Link><br /><span className="text-soft">{e.kind !== "schedule" && e.note ? `${e.note}, ` : ""}{e.dates.length > 1 ? `missed ${e.dates.length} times: ${e.dates.map((d) => showDay(d, { weekday: "short", day: "numeric" })).join(", ")}` : `${showDay(e.date)}, ${away(today, e.date)}`}</span></p>
                  <div className="flex flex-wrap gap-2">
                    {e.tick ? <button type="button" className="btn" aria-label={`Done: ${e.title}`} onClick={() => mark({ kind: e.kind, id: e.id, dates: e.dates, step: e.step, to: "done" })}>Done</button> : <Link className="btn" href={`/admin/${e.kind}/${e.id}`}>Update it</Link>}
                    {e.kind === "schedule" && <button type="button" className="btn quiet" aria-label={`Let go: ${e.title}`} onClick={() => mark({ kind: e.kind, id: e.id, dates: e.dates, to: "skip" })}>Let it go</button>}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
        <section className="card grid gap-3" aria-labelledby="t-soon">
          <h2 id="t-soon">Coming up</h2>
          {soon.length ? <ul className="grid gap-3">{soon.map((e) => <li key={e.key} className="soon" data-kind={e.kind}><p className="min-w-0"><Link href={`/admin/${e.kind}/${e.id}`} className="font-bold break-words hover:underline">{e.title}</Link><br /><span className="text-soft">{[e.note, showDay(e.date), e.time && showTime(e.time)].filter(Boolean).join(", ")}</span></p><span className="shrink-0 font-semibold">{away(today, e.date)}</span></li>)}</ul>
            : <p className="text-soft">No deadlines or events in the next 30 days.</p>}
        </section>
        <div className="grid gap-4 sm:grid-cols-2">
          {(["hackathons", "applications"] as const).map((k) => <Tally key={k} kind={k} items={data[k]} />)}
        </div>
      </div>
    </div>
  );
}

function Tally({ kind, items }: { kind: "hackathons" | "applications"; items: TrackItem[] }) {
  const { label, singular, statuses } = planner[kind];
  const counts = statuses!.map((s) => [s, items.filter((x) => x.status === s).length] as const).filter(([, n]) => n);
  return (
    <section className="card grid content-start justify-items-start gap-2">
      <h2><Link href={`/admin/${kind}`} className="hover:underline">{label}</Link></h2>
      {counts.length ? <dl className="tally">{counts.map(([s, n]) => <div key={s}><dt>{s}</dt><dd>{n}</dd></div>)}</dl> : <p className="text-soft">None yet</p>}
      <Link href={`/admin/${kind}/new`} className="btn" aria-label={`Add ${singular}`}>Add</Link>
    </section>
  );
}

/** A week at a time, one day open. */
export function Week({ saved }: { saved: PlannerData }) {
  const { data, problem, mark } = useTicks(saved), now = useNow();
  const [picked, setPicked] = useState("");
  if (!now) return <div className="min-h-[34rem]" aria-busy="true" />;
  const today = now.slice(0, 10), day = picked || today;
  const monday = addDays(day, -((weekday(day) + 6) % 7)), week = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const all = agenda(data, monday, week[6]), list = all.filter((e) => e.date === day);
  const repeating = data.schedule.filter((s) => s.repeat.mode !== "once");
  return (
    <div className="grid gap-6">
      <section className="card grid gap-4">
        <div className="flex items-center gap-2">
          <h2 className="mr-auto">{showDay(monday, { day: "numeric", month: "short" })} to {showDay(week[6], { day: "numeric", month: "short", year: "numeric" })}</h2>
          {day !== today && <button type="button" className="btn only-wide" onClick={() => setPicked("")}>Today</button>}
          <button type="button" className="btn" aria-label="Previous week" onClick={() => setPicked(addDays(day, -7))}>←</button>
          <button type="button" className="btn" aria-label="Next week" onClick={() => setPicked(addDays(day, 7))}>→</button>
        </div>
        <div className="week" role="group" aria-label="Day">
          {week.map((d) => { const mine = all.filter((e) => e.date === d), open = mine.filter((e) => !e.done).length; return (
            <button key={d} type="button" aria-pressed={d === day} data-today={d === today || undefined} aria-label={`${showDay(d, { weekday: "long", day: "numeric", month: "long" })}, ${mine.length} planned`} onClick={() => setPicked(d)}>
              <span>{showDay(d, { weekday: "short" })}</span><b>{Number(d.slice(8))}</b><i>{mine.length ? (open || "✓") : ""}</i>
            </button>); })}
        </div>
        <Problem text={problem} />
        <h3 className="big">{showDay(day, { weekday: "long", day: "numeric", month: "long" })}{day === today && <span className="chip ml-3">Today</span>}</h3>
        {list.length ? <ul>{list.map((e) => <Row key={e.key} e={e} mark={mark} />)}</ul> : <p className="text-soft">Nothing planned.</p>}
        <QuickAdd key={day} day={day} />
      </section>
      <section className="grid gap-3">
        <h2>What repeats</h2>
        {repeating.length === 0 && <p className="text-soft">Nothing yet. Add classes, practice or anything you do on set days, and it fills in every week.</p>}
        <ul className="grid gap-3 empty:hidden">
          {repeating.map((s) => (
            <li key={s.id} className="card flex flex-wrap items-center gap-x-6 gap-y-3">
              <p className="min-w-0 flex-1 basis-52"><Link href={`/admin/schedule/${s.id}`} className="text-lg font-bold break-words hover:underline">{s.title}</Link>{s.repeat.until && s.repeat.until < today && <span className="chip off ml-2">Ended</span>}<br /><span className="text-soft">{[describe(s.repeat), s.time && showTime(s.time)].filter(Boolean).join(", ")}</span></p>
              <div className="flex gap-2"><Link className="btn" href={`/admin/schedule/${s.id}`}>Edit</Link><ConfirmDelete action={deletePlan} hidden={{ _kind: "schedule", _id: s.id }} what={s.title} /></div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/** Hackathons or applications, with their status and timeline. */
export function Tracker({ kind, saved }: { kind: Exclude<PlanKind, "schedule">; saved: PlannerData }) {
  const { data, problem, mark } = useTicks(saved), now = useNow();
  const [filter, setFilter] = useState("");
  const [moved, move] = useOptimistic<Record<string, string>, [string, string]>({}, (m, [id, s]) => ({ ...m, [id]: s }));
  const status = useSave();
  const { statuses = [], closed = [], empty } = planner[kind], today = now.slice(0, 10);
  const items = data[kind].map((x) => ({ ...x, status: moved[x.id] ?? x.status }));
  if (!items.length) return <p className="card">{empty}</p>;
  const nextDate = (x: TrackItem) => [...x.timeline.filter((s) => !s.done).map((s) => s.date), x.start, x.status === statuses[0] ? x.deadline : ""].filter((d): d is string => !!d && d >= today).sort()[0] ?? "9";
  const shown = items.filter((x) => !filter || x.status === filter).sort((a, b) => Number(closed.includes(a.status)) - Number(closed.includes(b.status)) || nextDate(a).localeCompare(nextDate(b)));
  const used = statuses.filter((s) => items.some((x) => x.status === s));
  return (
    <div className="grid gap-4">
      {used.length > 1 && <div className="jump" role="group" aria-label="Filter by status">{["", ...used].map((s) => <button key={s} type="button" aria-pressed={filter === s} onClick={() => setFilter(s)}>{s || "All"} {s ? items.filter((x) => x.status === s).length : items.length}</button>)}</div>}
      <Problem text={problem || status.problem} />
      <ul className="grid gap-4">
        {shown.map((x) => (
          <li key={x.id} className="card grid gap-3">
            <div className="flex flex-wrap items-start gap-x-6 gap-y-3">
              <p className="min-w-0 flex-1 basis-52"><Link href={`/admin/${kind}/${x.id}`} className="text-lg font-bold break-words hover:underline">{x.title}</Link><br />
                <span className="text-soft">{(kind === "hackathons" ? [x.organiser, x.mode, x.start && `${showDay(x.start)}${x.finish && x.finish !== x.start ? ` to ${showDay(x.finish)}` : ""}`, x.result] : [x.role, x.type, x.pay, x.applied && `applied ${showDay(x.applied, { day: "numeric", month: "short" })}`]).filter(Boolean).join(", ")}</span></p>
              <select className="input status" data-closed={closed.includes(x.status) || undefined} aria-label={`Status of ${x.title}`} value={x.status} onChange={(e) => { const to = e.target.value; status.save(() => move([x.id, to]), () => setStatus(kind, x.id, to)); }}>{statuses.map((s) => <option key={s}>{s}</option>)}</select>
            </div>
            {x.deadline && x.status === statuses[0] && <p className="font-semibold">{kind === "hackathons" ? "Register" : "Apply"} by {showDay(x.deadline)}{today && `, ${away(today, x.deadline)}`}</p>}
            {x.timeline.length > 0 && <ol className="timeline">{x.timeline.map((s) => (
              <li key={s.id} data-done={s.done || undefined}>
                <button type="button" className="check" aria-pressed={s.done} aria-label={`${s.label} done`} onClick={() => mark({ kind, id: x.id, step: s.id, to: s.done ? "open" : "done" })}><svg viewBox="0 0 24 24" aria-hidden><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></button>
                <p className="min-w-0"><strong className="break-words">{s.label}</strong><br /><span className="text-soft">{s.date ? [showDay(s.date), s.time && showTime(s.time), today && !s.done && !closed.includes(x.status) && away(today, s.date)].filter(Boolean).join(", ") : "Date not known yet"}</span></p>
              </li>))}</ol>}
            <div className="actions"><Link className="btn quiet" href={`/admin/${kind}/${x.id}`}>Edit</Link>{x.url && <a className="btn quiet" href={x.url} target="_blank" rel="noreferrer">Open link</a>}{x.resume && <a className="btn quiet" href={`/api/files/${x.resume}`} target="_blank">Resume sent</a>}{x.work && <a className="btn quiet" href={x.work} target="_blank" rel="noreferrer">Submission</a>}<ConfirmDelete action={deletePlan} hidden={{ _kind: kind, _id: x.id }} what={x.title} /></div>
          </li>
        ))}
      </ul>
    </div>
  );
}
