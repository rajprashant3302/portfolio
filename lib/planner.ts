// The owner's private planner. Nothing here is imported by the public site.
import type { Field } from "./collections";

export type PlanKind = "schedule" | "hackathons" | "applications";
export type Step = { id: string; date: string; time: string; label: string; done: boolean };
export type Repeat = { mode: "once" | "daily" | "weekly" | "monthly"; date: string; days: number[]; until: string };
type PlanConfig = { label: string; singular: string; empty: string; statuses?: string[]; closed?: string[]; fields: Field[] };

const hackathonStatus = ["Interested", "Registered", "Taking part", "Submitted", "Finalist", "Won", "Finished", "Not selected"];
const jobStatus = ["To apply", "Applied", "Online test", "Interview", "Offer", "Accepted", "Rejected", "Withdrawn"];

export const planner: Record<PlanKind, PlanConfig> = {
  schedule: {
    label: "Schedule", singular: "schedule entry", empty: "",
    fields: [
      { name: "title", label: "What", type: "text", required: true, max: 120, placeholder: "DSA practice" },
      { name: "repeat", label: "When", type: "repeat" },
      { name: "time", label: "Starts at", type: "time" },
      { name: "end", label: "Ends at", type: "time" },
      { name: "place", label: "Place", type: "text", max: 120 },
      { name: "url", label: "Link", type: "url", help: "For example a meeting link." },
      { name: "notes", label: "Notes", type: "textarea", max: 1000 },
    ],
  },
  hackathons: {
    label: "Hackathons", singular: "hackathon", statuses: hackathonStatus, closed: ["Won", "Finished", "Not selected"],
    empty: "No hackathons yet. Add one with its rounds and deadlines, and they show up on your schedule.",
    fields: [
      { name: "title", label: "Hackathon", type: "text", required: true, max: 120 },
      { name: "status", label: "Status", type: "select", options: hackathonStatus },
      { name: "deadline", label: "Register by", type: "date", help: "On your schedule while the status is Interested." },
      { name: "start", label: "First day", type: "date" },
      { name: "finish", label: "Last day", type: "date" },
      { name: "timeline", label: "Timeline", type: "timeline", options: ["Idea submission", "Round 1", "Mentoring", "Final submission", "Final round", "Results"], help: "Every step with a date appears on your schedule." },
      { name: "organiser", label: "Organiser", type: "text", max: 120 },
      { name: "mode", label: "Online or in person", type: "select", options: ["Online", "In person", "Both"] },
      { name: "place", label: "Place", type: "text", max: 120 },
      { name: "team", label: "Team", type: "text", max: 200, help: "Team name and members." },
      { name: "url", label: "Hackathon link", type: "url" },
      { name: "work", label: "Your submission link", type: "url" },
      { name: "result", label: "Result or prize", type: "text", max: 160 },
      { name: "notes", label: "Notes", type: "textarea", max: 4000 },
    ],
  },
  applications: {
    label: "Applications", singular: "application", statuses: jobStatus, closed: ["Accepted", "Rejected", "Withdrawn"],
    empty: "No applications yet. Add every internship and placement you apply to, and follow each one here.",
    fields: [
      { name: "title", label: "Company", type: "text", required: true, max: 120 },
      { name: "role", label: "Role", type: "text", max: 120, placeholder: "Software engineering intern" },
      { name: "type", label: "Type", type: "select", options: ["Internship", "Placement", "Off-campus job", "Other"] },
      { name: "status", label: "Status", type: "select", options: jobStatus },
      { name: "deadline", label: "Apply by", type: "date", help: "On your schedule while the status is To apply." },
      { name: "applied", label: "Applied on", type: "date" },
      { name: "timeline", label: "Timeline", type: "timeline", options: ["Online test", "Group discussion", "Interview", "HR round", "Result"], help: "Every step with a date appears on your schedule." },
      { name: "resume", label: "Resume you sent", type: "pdf", private: true, help: "Keeps the exact version this company got. Only you can open it." },
      { name: "pay", label: "Stipend or package", type: "text", max: 80 },
      { name: "place", label: "Location", type: "text", max: 120 },
      { name: "url", label: "Job link", type: "url" },
      { name: "contact", label: "Contact or referral", type: "text", max: 200 },
      { name: "notes", label: "Notes", type: "textarea", max: 4000 },
    ],
  },
};
export const planKinds = Object.keys(planner) as PlanKind[];
export const isPlan = (k: unknown): k is PlanKind => typeof k === "string" && Object.hasOwn(planner, k);

export type PlanItem = { id: string; title: string; place: string; url: string; notes: string };
export type ScheduleItem = PlanItem & { repeat: Repeat; time: string; end: string; done: string[]; skip: string[] };
export type TrackItem = PlanItem & { status: string; deadline: string; timeline: Step[]; start?: string; finish?: string; organiser?: string; mode?: string; team?: string; work?: string; result?: string; role?: string; type?: string; applied?: string; resume?: string; pay?: string; contact?: string };
export type PlannerData = { schedule: ScheduleItem[]; hackathons: TrackItem[]; applications: TrackItem[] };
export type Tick = { kind: PlanKind; id: string; dates?: string[]; step?: string; to: "done" | "open" | "skip" };

/* Days are plain "2026-12-30" text, so no time zone can shift them. */
const utc = (day: string) => new Date(`${day}T00:00:00Z`);
export const addDays = (day: string, n: number) => { const d = utc(day); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const weekday = (day: string) => utc(day).getUTCDay();
export const between = (a: string, b: string) => Math.round((+utc(b) - +utc(a)) / 864e5);
export const showDay = (day: string, o: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" }) => utc(day).toLocaleDateString("en-GB", { ...o, timeZone: "UTC" });
export const showTime = (t: string) => { const [h, m] = t.split(":").map(Number); return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`; };
export const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export function away(today: string, day: string) {
  const n = between(today, day);
  return n === 0 ? "today" : n === 1 ? "tomorrow" : n === -1 ? "yesterday" : n > 0 ? `in ${n} days` : `${-n} days ago`;
}

export function occurs(r: Repeat, day: string) {
  if (!r.date || day < r.date || (r.mode !== "once" && r.until && day > r.until)) return false;
  if (r.mode === "daily") return true;
  if (r.mode === "weekly") return r.days.includes(weekday(day));
  if (r.mode === "monthly") { // the 31st falls on the last day of a shorter month
    const want = Number(r.date.slice(8)), now = Number(day.slice(8));
    return now === want || (now < want && addDays(day, 1).endsWith("-01"));
  }
  return day === r.date;
}

export function describe(r: Repeat) {
  const tail = r.until ? ` until ${showDay(r.until, { day: "numeric", month: "short", year: "numeric" })}` : "";
  if (r.mode === "daily") return `Every day${tail}`;
  if (r.mode === "weekly") {
    const days = [1, 2, 3, 4, 5, 6, 0].filter((d) => r.days.includes(d));
    const all = days.join("");
    return `${all === "12345" ? "Every weekday" : all === "1234560" ? "Every day" : `Every ${days.map((d) => (days.length === 1 ? DAYS[d] : DAYS[d].slice(0, 3))).join(", ")}`}${tail}`;
  }
  if (r.mode === "monthly") return `Every month on day ${Number(r.date.slice(8))}${tail}`;
  return showDay(r.date);
}

export type Entry = { key: string; kind: PlanKind; id: string; date: string; time: string; end: string; title: string; note: string; url: string; done: boolean; step?: string; /** can be ticked off */ tick: boolean; /** worth showing ahead of time */ dated: boolean; late: boolean };

/** Everything that falls between two days, in order. */
export function agenda(data: PlannerData, from: string, to: string): Entry[] {
  const out: Entry[] = [];
  for (let day = from; day <= to; day = addDays(day, 1)) {
    for (const s of data.schedule) if (occurs(s.repeat, day) && !s.skip.includes(day)) out.push({
      key: `${s.id}:${day}`, kind: "schedule", id: s.id, date: day, time: s.time, end: s.end, title: s.title, note: [s.place, s.notes].filter(Boolean).join(". "), url: s.url,
      done: s.done.includes(day), tick: true, dated: s.repeat.mode === "once" || s.repeat.mode === "monthly", late: true,
    });
  }
  const inside = (d?: string): d is string => !!d && d >= from && d <= to;
  for (const kind of ["hackathons", "applications"] as const) for (const x of data[kind]) {
    const base = { kind, id: x.id, time: "", end: "", url: x.url, done: false, tick: false, dated: true, late: true };
    const closed = planner[kind].closed!.includes(x.status);
    if (inside(x.deadline) && x.status === planner[kind].statuses![0]) out.push({ ...base, key: `${x.id}:by`, date: x.deadline, title: kind === "hackathons" ? `Register for ${x.title}` : `Apply to ${x.title}`, note: x.role || "Last day" });
    for (const s of x.timeline) if (inside(s.date) && (!closed || s.done)) out.push({ ...base, key: `${x.id}:${s.id}`, step: s.id, date: s.date, time: s.time, title: s.label, note: [x.title, x.role].filter(Boolean).join(", "), done: s.done, tick: true });
    if (x.start && !closed && x.status !== "Interested") {
      const last = x.finish || x.start, days = Math.min(between(x.start, last) + 1, 60);
      for (let n = 0; n < days; n++) { const d = addDays(x.start, n); if (inside(d)) out.push({ ...base, key: `${x.id}:d${n}`, date: d, title: x.title, note: days > 1 ? `Hackathon, day ${n + 1} of ${days}` : "Hackathon", dated: n === 0, late: false }); }
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || (a.time || "00").localeCompare(b.time || "00") || a.title.localeCompare(b.title));
}

/** Left undone: a week back for the routine, a month back for one-off things. Repeats of one thing share a row. */
export function missed(data: PlannerData, today: string) {
  const rows = new Map<string, Entry & { dates: string[] }>();
  for (const e of agenda(data, addDays(today, -30), addDays(today, -1))) {
    if (e.done || !e.late || (!e.dated && e.date < addDays(today, -7))) continue;
    const key = e.kind === "schedule" ? e.id : e.key, row = rows.get(key);
    if (row) row.dates.push(e.date); else rows.set(key, { ...e, dates: [e.date] });
  }
  return [...rows.values()];
}

export function applyTick(data: PlannerData, t: Tick): PlannerData {
  if (t.kind === "schedule") return { ...data, schedule: data.schedule.map((s) => {
    if (s.id !== t.id) return s;
    const rest = (a: string[]) => a.filter((d) => !t.dates?.includes(d));
    return { ...s, done: t.to === "done" ? [...rest(s.done), ...(t.dates ?? [])] : rest(s.done), skip: t.to === "skip" ? [...rest(s.skip), ...(t.dates ?? [])] : rest(s.skip) };
  }) };
  return { ...data, [t.kind]: data[t.kind].map((x) => (x.id !== t.id ? x : { ...x, timeline: x.timeline.map((s) => (s.id === t.step ? { ...s, done: t.to !== "open" } : s)) })) };
}
