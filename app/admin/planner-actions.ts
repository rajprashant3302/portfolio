"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { connect } from "@/lib/db";
import { Plans } from "@/lib/planner-data";
import { isPlan, planner, planKinds, type Tick } from "@/lib/planner";
import { getProfile } from "@/lib/data";
import { isFileId, readBytes, storeFile, swapFile } from "@/lib/files";
import { parseFields } from "@/lib/validate";
import type { FormState } from "@/app/actions";

const str = (f: FormData, k: string) => { const v = f.get(k); return typeof v === "string" ? v : ""; };
const isId = (s: string) => /^[a-f0-9]{24}$/.test(s);
const refresh = () => revalidatePath("/admin", "layout");

export async function savePlan(_p: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  await connect();
  const kind = str(form, "_kind"), once = /^[a-f0-9]{32}$/.exec(str(form, "_once"))?.[0];
  let id = str(form, "_id");
  if (!isPlan(kind) || (id && !isId(id))) return { error: "Something is off with this form. Reload the page." };
  // Sent twice because the first reply was lost: carry on with the first.
  if (!id && once) id = String((await Plans[kind].findOne({ once }).select("_id").lean())?._id ?? "");
  const parsed = parseFields(planner[kind].fields, form);
  if (!parsed.ok) return { error: parsed.error };
  const { data } = parsed;
  if (data.start && data.finish && String(data.finish) < String(data.start)) return { error: "Last day must be on or after First day." };
  if (data.finish && !data.start) return { error: "Add the First day too." };
  if (id) {
    const before = (await Plans[kind].findByIdAndUpdate(id, { $set: data }, { returnDocument: "before" }).lean()) as Record<string, unknown> | null;
    if (!before) return { error: "This was deleted in another tab." };
    if (kind === "applications") await swapFile(before.resume, data.resume);
  } else {
    await Plans[kind].create({ ...data, ...(once ? { once } : {}) });
    if (kind === "applications") await swapFile("", data.resume);
  }
  refresh();
  return { ok: "Saved.", go: `/admin/${kind}` };
}

export async function deletePlan(form: FormData) {
  await requireAdmin();
  await connect();
  const kind = str(form, "_kind"), id = str(form, "_id");
  if (!isPlan(kind) || !isId(id)) return;
  const gone = (await Plans[kind].findByIdAndDelete(id).lean()) as Record<string, unknown> | null;
  if (gone?.resume) await swapFile(gone.resume, "");
  refresh();
  redirect(`/admin/${kind}`);
}

/** A private copy of the resume now on the site, so replacing that one later changes nothing here. */
export async function copyResume(): Promise<{ id?: string; error?: string }> {
  await requireAdmin();
  const { resume } = await getProfile(), data = isFileId(resume) ? await readBytes(resume) : null;
  return data ? { id: await storeFile(data, "resume.pdf", "application/pdf", true) } : { error: "Your site has no resume yet." };
}

export async function setStatus(kind: string, id: string, status: string) {
  await requireAdmin();
  await connect();
  if (!isPlan(kind) || !isId(String(id)) || !planner[kind].statuses?.includes(status)) return;
  await Plans[kind].updateOne({ _id: String(id) }, { $set: { status } });
  refresh();
}

const tickShape = z.object({
  kind: z.enum(planKinds as [Tick["kind"], ...Tick["kind"][]]), id: z.string().regex(/^[a-f0-9]{24}$/),
  dates: z.array(z.iso.date()).max(31).optional(), step: z.string().regex(/^[a-z0-9]{8}$/).optional(), to: z.enum(["done", "open", "skip"]),
});

export async function tick(input: Tick) {
  await requireAdmin();
  await connect();
  const ok = tickShape.safeParse(input);
  if (!ok.success) return;
  const { kind, id, dates = [], step, to } = ok.data;
  if (kind === "schedule") {
    if (to === "open") await Plans[kind].updateOne({ _id: id }, { $pull: { done: { $in: dates }, skip: { $in: dates } } });
    else await Plans[kind].updateOne({ _id: id }, { $addToSet: { [to]: { $each: dates } }, $pull: { [to === "done" ? "skip" : "done"]: { $in: dates } } });
  } else if (step) await Plans[kind].updateOne({ _id: id, "timeline.id": step }, { $set: { "timeline.$.done": to !== "open" } });
  refresh();
}
