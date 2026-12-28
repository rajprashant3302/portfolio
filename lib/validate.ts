import { z } from "zod";
import { defaultSections, sectionKeys, type Field, type SectionSetting } from "./collections";

const httpUrl = z.url({ protocol: /^https?$/, error: "must be a full link starting with http:// or https://" }).max(500);
const fileId = z.string().regex(/^[a-f0-9]{24}$/);

export const slugify = (s: string) =>
  s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);

export const emptyValue = (f: Field): unknown =>
  f.type === "checkbox" ? false : f.type === "sections" ? defaultSections : f.type === "tags" || f.type === "links" || f.type === "gallery" || f.type === "timeline" ? []
    : f.type === "repeat" ? { mode: "once", date: "", days: [], until: "" } : f.type === "select" ? f.options?.[0] ?? "" : f.default ?? "";

/** Keeps every known section exactly once, whatever was stored. */
export function cleanSections(v: SectionSetting[]): SectionSetting[] {
  const known = v.filter((s, i) => sectionKeys.includes(s.key) && v.findIndex((x) => x.key === s.key) === i)
    .map(({ key, menu, show }) => ({ key, menu: menu ?? "", show: show !== false }));
  return [...known, ...defaultSections.filter((d) => !known.some((k) => k.key === d.key))];
}

const day = z.union([z.iso.date(), z.literal("")]);
const clock = /^([01]\d|2[0-3]):[0-5]\d$/;
const stepsShape = z.array(z.object({ id: z.string().regex(/^[a-z0-9]{8}$/), date: day, time: z.union([z.string().regex(clock), z.literal("")]), label: z.string().trim().max(80), done: z.boolean() })).max(40);
const repeatShape = z.object({ mode: z.enum(["once", "daily", "weekly", "monthly"]), date: day, days: z.array(z.number().int().min(0).max(6)).max(7), until: day });

type Parsed = { ok: true; data: Record<string, unknown> } | { ok: false; error: string };

export function parseFields(fields: Field[], form: FormData): Parsed {
  const data: Record<string, unknown> = {};
  for (const f of fields) {
    const entry = form.get(f.name);
    const raw = typeof entry === "string" ? entry.replace(/\r\n/g, "\n").trim() : "";
    const fail = (why: string): Parsed => ({ ok: false, error: `${f.label} ${why}.` });

    if (f.type === "checkbox") { data[f.name] = raw === "on"; continue; }
    if (!raw) {
      if (f.required) return fail("is required");
      data[f.name] = f.type === "color" || f.type === "sections" ? emptyValue(f) : emptyValue({ ...f, default: "" });
      continue;
    }
    if (f.max && raw.length > f.max) return fail(`is too long (${raw.length} of ${f.max} characters)`);

    switch (f.type) {
      case "url":
        if (!httpUrl.safeParse(raw).success) return fail("must be a full link starting with http:// or https://");
        data[f.name] = raw;
        break;
      case "email":
        if (!z.email().max(200).safeParse(raw).success) return fail("doesn't look like an email address");
        data[f.name] = raw;
        break;
      case "date":
        if (!z.iso.date().safeParse(raw).success) return fail("must be a real date");
        data[f.name] = raw;
        break;
      case "time":
        if (!clock.test(raw)) return fail("must be a time like 18:30");
        data[f.name] = raw;
        break;
      case "select":
        if (!f.options?.includes(raw)) return fail("must be one of the choices");
        data[f.name] = raw;
        break;
      case "timeline": {
        let json: unknown;
        try { json = JSON.parse(raw); } catch { return fail("could not be read"); }
        const steps = stepsShape.safeParse(json);
        if (!steps.success) return fail("has a step with a wrong date or time, or more than 40 steps");
        const used = steps.data.filter((s) => s.label || s.date || s.time);
        if (used.some((s) => !s.label)) return fail("has a step without a name");
        data[f.name] = used.sort((a, b) => (a.date || "9").localeCompare(b.date || "9") || a.time.localeCompare(b.time));
        break;
      }
      case "repeat": {
        let json: unknown;
        try { json = JSON.parse(raw); } catch { return fail("could not be read"); }
        const r = repeatShape.safeParse(json);
        if (!r.success) return fail("needs a real date");
        const { mode } = r.data, days = [...new Set(r.data.days)].sort();
        if (mode === "weekly" && !days.length) return fail("needs at least one day of the week");
        const today = z.iso.date().safeParse(form.get("_today")); // the device's own day, not the server's
        const date = r.data.date || (today.success ? today.data : new Date().toISOString().slice(0, 10));
        const until = mode === "once" ? "" : r.data.until;
        if (until && until < date) return fail("ends before it starts");
        data[f.name] = { mode, date, days: mode === "weekly" ? days : [], until };
        break;
      }
      case "tags":
        data[f.name] = [...new Set(raw.split(",").map((t) => t.trim().slice(0, 32)).filter(Boolean))].slice(0, 20);
        break;
      case "image":
      case "pdf":
        if (!fileId.safeParse(raw).success) return fail("could not be read, please upload it again");
        data[f.name] = raw;
        break;
      case "links": {
        let json: unknown;
        try { json = JSON.parse(raw); } catch { return fail("could not be read"); }
        const links = z.array(z.object({ label: z.string().trim().min(1).max(30), url: httpUrl })).max(12).safeParse(json);
        if (!links.success) return fail("each need a name and a full link starting with https://");
        data[f.name] = links.data;
        break;
      }
      case "gallery": {
        let json: unknown;
        try { json = JSON.parse(raw); } catch { return fail("could not be read"); }
        const list = z.array(z.union([fileId, httpUrl])).max(12).safeParse(json);
        if (!list.success) return fail("need full links starting with https://, and 12 at most");
        data[f.name] = [...new Set(list.data)];
        break;
      }
      case "color":
        if (!/^#[0-9a-f]{6}$/i.test(raw)) return fail("must be a colour like #0f7a66");
        data[f.name] = raw.toLowerCase();
        break;
      case "sections": {
        let json: unknown;
        try { json = JSON.parse(raw); } catch { return fail("could not be read"); }
        const list = z.array(z.object({ key: z.enum(sectionKeys), menu: z.string().trim().max(24), show: z.boolean() })).max(20).safeParse(json);
        if (!list.success) return fail("menu names can be up to 24 characters");
        data[f.name] = cleanSections(list.data);
        break;
      }
      default:
        data[f.name] = raw;
    }
  }
  return { ok: true, data };
}
