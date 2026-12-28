"use client";

import { Fragment, useEffect, useId, useRef, useState } from "react";
import type { Field, SectionSetting, SocialLink } from "@/lib/collections";
import { ActionForm, useRestored } from "./admin-draft";
import { copyResume } from "@/app/admin/planner-actions";
import { DAYS, type Repeat, type Step } from "@/lib/planner";

export { ActionForm };

/** A field value out of a draft, in the shape its input expects. */
function fromDraft(f: Field, raw = ""): unknown {
  if (f.type === "checkbox") return raw === "on";
  if (f.type === "tags") return raw.split(",").map((t) => t.trim()).filter(Boolean);
  if (f.type === "gallery" || f.type === "links" || f.type === "sections" || f.type === "timeline" || f.type === "repeat") { try { return JSON.parse(raw); } catch { return f.type === "repeat" ? undefined : []; } }
  return raw;
}

const anchor = (group: string) => `g-${group.toLowerCase().replace(/[^a-z]+/g, "-")}`;

export function Fields({ fields, values }: { fields: Field[]; values: Record<string, unknown> }) {
  const restored = useRestored();
  const groups = fields.flatMap((f) => (f.group ? [f.group] : []));
  return (
    <>
      {groups.length > 2 && <nav aria-label="Jump to" className="jump">{groups.map((g) => <a key={g} href={`#${anchor(g)}`}>{g}</a>)}</nav>}
      {fields.map((f) => (
        <Fragment key={f.name}>
          {f.group && <h2 id={anchor(f.group)} className="group">{f.group}</h2>}
          <FieldInput field={f} value={restored ? fromDraft(f, restored[f.name]) : values[f.name]} />
        </Fragment>
      ))}
    </>
  );
}

/** A lone tick box that also comes back from a draft. */
export function Tick({ name, label, on }: { name: string; label: string; on: boolean }) {
  const restored = useRestored();
  return <label className="tick"><input type="checkbox" name={name} defaultChecked={restored ? restored[name] === "on" : on} />{label}</label>;
}

/** Formatting buttons: the symbols are hard to reach on a phone keyboard. */
function Toolbar({ target }: { target: string }) {
  function put(before: string, after: string, sample: string, line = false) {
    const el = document.getElementById(target) as HTMLTextAreaElement;
    const { selectionStart: s, selectionEnd: e, value } = el, text = value.slice(s, e) || sample;
    const lead = line && s > 0 && value[s - 1] !== "\n" ? "\n\n" : "";
    el.focus();
    el.setRangeText(lead + before + (line ? text.replaceAll("\n", `\n${before.startsWith("`") ? "" : before}`) : text) + after, s, e, "end");
    const at = s + lead.length + before.length;
    if (s === e) el.setSelectionRange(at, at + text.length);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }
  const tools: [string, () => void][] = [
    ["Heading", () => put("## ", "\n\n", "Heading", true)], ["Bold", () => put("**", "**", "bold")], ["Italic", () => put("*", "*", "italic")],
    ["List", () => put("- ", "\n", "item", true)], ["Quote", () => put("> ", "\n\n", "quote", true)], ["Link", () => put("[", "](https://)", "text")],
    ["Code", () => put("```\n", "\n```\n", "code", true)],
  ];
  return <div className="tools" role="group" aria-label="Formatting">{tools.map(([name, run]) => <button key={name} type="button" onPointerDown={(e) => e.preventDefault()} onClick={run}>{name}</button>)}</div>;
}

function FieldInput({ field: f, value }: { field: Field; value: unknown }) {
  const id = useId();
  const help = f.help && <p id={`${id}-h`} className="text-sm text-soft">{f.help}</p>;
  const common = { id, name: f.name, required: f.required, placeholder: f.placeholder, "aria-describedby": f.help ? `${id}-h` : undefined };

  if (f.type === "checkbox") return (
    <div>
      <label className="tick">
        <input type="checkbox" name={f.name} defaultChecked={Boolean(value)} aria-describedby={common["aria-describedby"]} />{f.label}
      </label>
      {help}
    </div>
  );
  if (f.type === "image" || f.type === "pdf") return <FileInput field={f} initial={String(value ?? "")} />;
  if (f.type === "gallery") return <GalleryInput field={f} initial={(value as string[]) ?? []} />;
  if (f.type === "sections") return <SectionsInput field={f} initial={(value as SectionSetting[]) ?? []} />;
  if (f.type === "color") return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="font-semibold">{f.label}</label>
      <input {...common} type="color" defaultValue={String(value || f.default)} className="h-12 w-28 cursor-pointer rounded-lg border border-line bg-card p-1" />
      {help}
    </div>
  );
  if (f.type === "timeline") return <TimelineInput field={f} initial={(value as Step[]) ?? []} />;
  if (f.type === "repeat") return <RepeatInput field={f} initial={value as Repeat | undefined} />;
  if (f.type === "select") return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="font-semibold">{f.label}</label>
      <select {...common} defaultValue={String(value || f.options?.[0])} className="input">{f.options?.map((o) => <option key={o}>{o}</option>)}</select>
      {help}
    </div>
  );
  if (f.type === "links") return <LinksInput field={f} initial={(value as SocialLink[]) ?? []} />;

  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="font-semibold">{f.label}{!f.required && <span className="font-normal text-soft"> (optional)</span>}</label>
      {f.markdown && <Toolbar target={id} />}
      {f.type === "textarea"
        ? <textarea {...common} maxLength={f.max} rows={(f.max ?? 0) > 30000 ? 24 : (f.max ?? 0) > 1000 ? 9 : 3} defaultValue={String(value ?? "")} className={f.markdown ? "input min-h-[50svh]" : "input"} />
        : <input {...common} maxLength={f.max} autoCapitalize={f.type === "url" || f.type === "email" || f.name === "slug" ? "none" : undefined} type={f.type === "url" || f.type === "email" || f.type === "date" || f.type === "time" ? f.type : "text"} defaultValue={f.type === "tags" ? ((value as string[]) ?? []).join(", ") : String(value ?? "")} className="input" />}
      {help}
    </div>
  );
}

const newStep = (label = ""): Step => ({ id: Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => b.toString(16).padStart(2, "0")).join(""), date: "", time: "", label, done: false });

/** Rounds, tests and deadlines, each with its own date. */
function TimelineInput({ field: f, initial }: { field: Field; initial: Step[] }) {
  const [steps, setSteps] = useState(initial);
  const set = (id: string, change: Partial<Step>) => setSteps((all) => all.map((s) => (s.id === id ? { ...s, ...change } : s)));
  return (
    <fieldset className="grid gap-3">
      <legend className="mb-1.5 font-semibold">{f.label} <span className="font-normal text-soft">(optional)</span></legend>
      <input type="hidden" name={f.name} value={JSON.stringify(steps)} />
      {steps.map((s, i) => (
        <div key={s.id} className="row grid gap-2">
          <input aria-label={`Step ${i + 1}`} placeholder="What happens" maxLength={80} value={s.label} onChange={(e) => set(s.id, { label: e.target.value })} className="input" />
          <div className="grid grid-cols-2 gap-2">
            <input aria-label={`Step ${i + 1} date`} type="date" value={s.date} onChange={(e) => set(s.id, { date: e.target.value })} className="input min-w-0" />
            <input aria-label={`Step ${i + 1} time`} type="time" value={s.time} onChange={(e) => set(s.id, { time: e.target.value })} className="input min-w-0" />
          </div>
          <div className="flex items-center justify-between gap-2">
            <label className="tick"><input type="checkbox" checked={s.done} onChange={(e) => set(s.id, { done: e.target.checked })} />Done</label>
            <button type="button" className="btn quiet" aria-label={`Remove step ${i + 1}`} onClick={() => setSteps((all) => all.filter((x) => x.id !== s.id))}>Remove</button>
          </div>
        </div>
      ))}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Add a step">
        {f.options?.map((o) => <button key={o} type="button" className="btn soft" onClick={() => setSteps((all) => [...all, newStep(o)])}>+ {o}</button>)}
        <button type="button" className="btn soft" onClick={() => setSteps((all) => [...all, newStep()])}>+ Other step</button>
      </div>
      <p className="text-sm text-soft">{f.help}</p>
    </fieldset>
  );
}

const MODES: [Repeat["mode"], string][] = [["once", "Once"], ["daily", "Every day"], ["weekly", "Chosen days"], ["monthly", "Monthly"]];

/** One day, or a pattern such as every Wednesday. */
function RepeatInput({ field: f, initial }: { field: Field; initial?: Repeat }) {
  const id = useId();
  const [r, setR] = useState<Repeat>(initial ?? { mode: "once", date: "", days: [], until: "" });
  const today = useRef<HTMLInputElement>(null);
  useEffect(() => { const d = new Date(); today.current!.value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; });
  return (
    <fieldset className="grid gap-4">
      <legend className="mb-1.5 font-semibold">{f.label}</legend>
      <input type="hidden" name={f.name} value={JSON.stringify(r)} /><input ref={today} type="hidden" name="_today" />
      <div className="choices">{MODES.map(([mode, name]) => <button key={mode} type="button" aria-pressed={r.mode === mode} onClick={() => setR({ ...r, mode })}>{name}</button>)}</div>
      {r.mode === "weekly" && (
        <div className="days" role="group" aria-label="Days of the week">
          {[1, 2, 3, 4, 5, 6, 0].map((d) => <button key={d} type="button" aria-label={DAYS[d]} aria-pressed={r.days.includes(d)} onClick={() => setR({ ...r, days: r.days.includes(d) ? r.days.filter((x) => x !== d) : [...r.days, d] })}>{DAYS[d].slice(0, 3)}</button>)}
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-1.5"><label htmlFor={id} className="font-semibold">{r.mode === "once" ? "Date" : "Starting from"}</label><input id={id} type="date" value={r.date} onChange={(e) => setR({ ...r, date: e.target.value })} className="input" /><p className="text-sm text-soft">Blank means today.</p></div>
        {r.mode !== "once" && <div className="grid gap-1.5"><label htmlFor={`${id}u`} className="font-semibold">Until <span className="font-normal text-soft">(optional)</span></label><input id={`${id}u`} type="date" min={r.date} value={r.until} onChange={(e) => setR({ ...r, until: e.target.value })} className="input" /></div>}
      </div>
    </fieldset>
  );
}

const LIMIT = 4 * 1024 * 1024;

/** Phone photos are far bigger than a web page needs: shrink them before they use up mobile data. */
async function shrink(file: File): Promise<Blob> {
  if (file.size < 1.2 * 1024 * 1024 || !/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
  try {
    const pic = await createImageBitmap(file), k = Math.min(1, 2200 / Math.max(pic.width, pic.height));
    const c = Object.assign(document.createElement("canvas"), { width: Math.round(pic.width * k), height: Math.round(pic.height * k) });
    c.getContext("2d")!.drawImage(pic, 0, 0, c.width, c.height); pic.close();
    const small = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/webp", 0.86));
    return small && small.size < file.size ? small : file;
  } catch { return file; } // not readable here: let the server decide
}

const reconnect = () => new Promise<void>((ok) => {
  const go = () => { clearTimeout(t); removeEventListener("online", go); ok(); };
  const t = setTimeout(go, 4000);
  addEventListener("online", go);
});

/** Uploads a file, waiting out a lost connection instead of giving up. */
async function sendFile(file: File, kind: string, say: (note: string) => void, hidden = false): Promise<string> {
  const data = kind === "image" ? await shrink(file) : file;
  if (data.size > LIMIT) throw new Error(`${file.name} is over 4 MB.`);
  for (let tries = 0; tries < 75; tries++) { // about five minutes
    let res: Response;
    try {
      const body = new FormData();
      body.set("file", data, file.name); body.set("kind", kind); if (hidden) body.set("private", "1");
      res = await fetch("/api/admin/upload", { method: "POST", body });
    } catch {
      say("The connection dropped. The upload carries on when you're back.");
      await reconnect();
      say("Uploading…");
      continue;
    }
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(`${file.name}: ${json.error ?? "the upload failed. Try again."}`);
    return json.id;
  }
  throw new Error(`${file.name} didn't upload. Choose it again when you're back online.`);
}

/** Several pictures, uploaded or linked. The first one is the top image. */
function GalleryInput({ field: f, initial }: { field: Field; initial: string[] }) {
  const id = useId();
  const [images, setImages] = useState(initial);
  const [link, setLink] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const add = (src: string) => setImages((all) => (all.includes(src) ? all : [...all, src]));

  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = [...(e.target.files ?? [])];
    e.target.value = "";
    if (!files.length) return;
    setBusy(true); setNote("Uploading…");
    const problems: string[] = [];
    for (const file of files) {
      try { add(await sendFile(file, "image", setNote)); } catch (err) { problems.push(err instanceof Error ? err.message : `${file.name} failed.`); }
    }
    setBusy(false);
    setNote(problems.join(" ") || `${files.length === 1 ? "Image" : `${files.length} images`} ready. Save to publish.`);
  }
  function addLink() {
    const url = link.trim();
    if (!/^https?:\/\/\S+\.\S+/.test(url)) return setNote("Paste a full link starting with https://");
    add(url); setLink(""); setNote("Link added. Save to publish.");
  }

  return (
    <fieldset className="grid gap-3">
      <legend className="mb-1.5 font-semibold">{f.label} <span className="font-normal text-soft">(optional)</span></legend>
      <input type="hidden" name={f.name} value={JSON.stringify(images)} />
      {images.length > 0 && (
        <ul className="grid gap-4 grid-cols-2 lg:grid-cols-3">
          {images.map((src, i) => (
            <li key={src} className="grid content-start gap-2">
              <div className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={/^https?:/.test(src) ? src : `/api/files/${src}`} referrerPolicy="no-referrer" alt={`Image ${i + 1}`} className="aspect-video w-full rounded-lg border border-line object-cover" />
                {i === 0 && <span className="absolute top-2 left-2 rounded bg-ink px-2 text-sm font-bold text-panel">Top image</span>}
              </div>
              <div className="flex flex-wrap gap-2">
                {i > 0 && <button type="button" className="btn" onClick={() => setImages((all) => [src, ...all.filter((x) => x !== src)])} aria-label={`Make image ${i + 1} the top image`}>Make top</button>}
                <button type="button" className="btn" onClick={() => setImages((all) => all.filter((x) => x !== src))} aria-label={`Remove image ${i + 1}`}>Remove</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <label className="btn pick justify-self-start">{busy ? "Uploading…" : "Choose images"}<input id={id} type="file" multiple disabled={busy} onChange={upload} accept="image/jpeg,image/png,image/webp,image/avif,image/gif" className="sr-only" /></label>
      <div className="flex flex-wrap gap-2">
        <input aria-label="Image link" type="url" placeholder="Or paste an image link: https://" value={link} onChange={(e) => setLink(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addLink(); } }} className="input min-w-0 flex-1 basis-52" />
        <button type="button" className="btn" onClick={addLink}>Add link</button>
      </div>
      <p role="status" className="text-sm text-soft">{note || f.help}</p>
    </fieldset>
  );
}

function FileInput({ field: f, initial }: { field: Field; initial: string }) {
  const id = useId();
  const [file, setFile] = useState(initial);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0];
    e.target.value = "";
    if (!picked) return;
    setBusy(true); setNote("Uploading…");
    try {
      setFile(await sendFile(picked, f.type, setNote, f.private)); setNote(`${picked.name} is ready. Save to ${f.private ? "keep" : "publish"} it.`);
    } catch (err) {
      setNote(err instanceof Error && err.message ? err.message : "The upload failed. Try again.");
    } finally { setBusy(false); }
  }

  return (
    <div className="grid gap-2">
      <p className="font-semibold">{f.label} <span className="font-normal text-soft">(optional)</span></p>
      <input type="hidden" name={f.name} value={file} />
      <div className="flex flex-wrap items-center gap-4">
        {file && (f.type === "image"
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={`/api/files/${file}`} alt="Current upload" className="h-24 w-32 rounded-lg border border-line object-cover" />
          : <a href={`/api/files/${file}`} target="_blank" className="font-semibold underline">Open current PDF</a>)}
        <label className="btn pick">{busy ? "Uploading…" : `${file ? "Replace" : "Choose"} ${f.type === "pdf" ? "PDF" : "image"}`}<input id={id} type="file" aria-label={f.label} disabled={busy} onChange={upload} accept={f.type === "pdf" ? "application/pdf" : "image/jpeg,image/png,image/webp,image/avif,image/gif"} className="sr-only" /></label>
        {f.private && !file && <button type="button" className="btn" disabled={busy} onClick={async () => {
          setBusy(true); setNote("Copying…");
          try { const r = await copyResume(); if (r.id) setFile(r.id); setNote(r.error ?? "A copy of your site's resume is ready. Save to keep it."); } catch { setNote("That didn't work. Check your connection and try again."); }
          setBusy(false);
        }}>Use the one on my site</button>}
        {file && <button type="button" onClick={() => { setFile(""); setNote("Removed. Save to confirm."); }} className="btn">Remove</button>}
      </div>
      <p role="status" className="text-sm text-soft">{note || f.help}</p>
    </div>
  );
}

function LinksInput({ field: f, initial }: { field: Field; initial: SocialLink[] }) {
  const [rows, setRows] = useState(() => initial.map((r, k) => ({ ...r, k })));
  const next = useRef(initial.length);
  const edit = (k: number, part: Partial<SocialLink>) => setRows((all) => all.map((r) => (r.k === k ? { ...r, ...part } : r)));
  const filled = rows.filter((r) => r.label.trim() || r.url.trim()).map(({ label, url }) => ({ label: label.trim(), url: url.trim() }));
  return (
    <fieldset className="grid gap-3">
      <legend className="mb-1.5 font-semibold">{f.label}</legend>
      <input type="hidden" name={f.name} value={JSON.stringify(filled)} />
      {rows.map((r) => (
        <div key={r.k} className="row grid gap-2 sm:grid-cols-[10rem_1fr_auto]">
          <input aria-label="Link name" placeholder="GitHub" maxLength={30} value={r.label} onChange={(e) => edit(r.k, { label: e.target.value })} className="input" />
          <input aria-label="Link address" type="url" autoCapitalize="none" placeholder="https://" value={r.url} onChange={(e) => edit(r.k, { url: e.target.value })} className="input" />
          <button type="button" className="btn" onClick={() => setRows((all) => all.filter((x) => x.k !== r.k))}>Remove</button>
        </div>
      ))}
      <button type="button" className="btn justify-self-start" onClick={() => setRows((all) => [...all, { label: "", url: "", k: next.current++ }])}>Add a link</button>
      {f.help && <p className="text-sm text-soft">{f.help}</p>}
    </fieldset>
  );
}

function SectionsInput({ field: f, initial }: { field: Field; initial: SectionSetting[] }) {
  const [rows, setRows] = useState(initial);
  const edit = (i: number, part: Partial<SectionSetting>) => setRows((all) => all.map((r, j) => (j === i ? { ...r, ...part } : r)));
  const move = (i: number, by: number) => setRows((all) => { const next = [...all]; [next[i], next[i + by]] = [next[i + by], next[i]]; return next; });
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-1 font-semibold">{f.label}</legend>
      <p className="mb-2 text-sm text-soft">{f.help}</p>
      <input type="hidden" name={f.name} value={JSON.stringify(rows)} />
      {rows.map((r, i) => {
        const name = r.key === "stats" ? "numbers" : r.key;
        return (
          <div key={r.key} className="row flex flex-wrap items-center gap-3">
            <label className="tick min-w-36 flex-1 capitalize sm:flex-none sm:w-44"><input type="checkbox" checked={r.show} onChange={(e) => edit(i, { show: e.target.checked })}/>{name}</label>
            <span className={`w-16 text-sm font-bold ${r.show ? "text-good" : "text-soft"}`}>{r.show ? "Shown" : "Hidden"}</span>
            <input aria-label={`Menu name for ${name}`} placeholder="Not in menu" maxLength={24} value={r.menu} onChange={(e) => edit(i, { menu: e.target.value })} className="input min-w-0 flex-1 basis-32" />
            <button type="button" className="btn" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move ${name} up`}>↑</button>
            <button type="button" className="btn" disabled={i === rows.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${name} down`}>↓</button>
          </div>
        );
      })}
    </fieldset>
  );
}

/** Delete button that asks once, in place. */
export function ConfirmDelete({ action, hidden, what }: { action: (f: FormData) => void | Promise<void>; hidden: Record<string, string>; what: string }) {
  const [sure, setSure] = useState(false);
  if (!sure) return <button type="button" className="btn quiet" onClick={() => setSure(true)} aria-label={`Delete ${what}`}>Delete</button>;
  return (
    <form action={action} className="flex gap-2">
      {Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <button autoFocus className="btn btn-danger" aria-label={`Yes, delete ${what}`}>Yes, delete</button>
      <button type="button" className="btn" onClick={() => setSure(false)}>Keep</button>
    </form>
  );
}
