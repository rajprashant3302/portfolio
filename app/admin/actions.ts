"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { AdminModel, Items, MessageModel, ProfileModel, SiteModel, allow, connect, hasDb } from "@/lib/db";
import { endSession, requireAdmin, startSession } from "@/lib/auth";
import { checkPassword, hashPassword, passwordProblem } from "@/lib/password";
import { getConfig, isCollection, profileFields, siteFields, type Field } from "@/lib/collections";
import { parseFields, slugify } from "@/lib/validate";
import { swapFile } from "@/lib/files";
import { clientIp } from "@/lib/request";
import type { FormState } from "@/app/actions";

const str = (f: FormData, k: string) => { const v = f.get(k); return typeof v === "string" ? v : ""; };
const isId = (s: string) => /^[a-f0-9]{24}$/.test(s);
const refreshAll = () => revalidatePath("/", "layout");
const fileFields = (fields: Field[]) => fields.filter((f) => f.type === "image" || f.type === "pdf" || f.type === "gallery");

// Compared against when the email is unknown, so both cases take the same time.
const DUMMY = "$2b$12$gTgqPQsTGPeO7SHqjaVua.eeKAGyVTxuxWkv76wNldINxeK1.ylnq";

export async function login(_p: FormState, form: FormData): Promise<FormState> {
  if (!hasDb()) return { error: "MONGODB_URI is not set. Add it to .env.local and restart." };
  const email = str(form, "email").trim().toLowerCase().slice(0, 200);
  const password = str(form, "password");
  if (!email || !password) return { error: "Enter your email and password." };
  try {
    await connect();
    const [byIp, byEmail] = await Promise.all([allow(`login:ip:${await clientIp()}`, 8, 15), allow(`login:email:${email}`, 25, 15)]);
    if (!byIp || !byEmail) return { error: "Too many attempts. Wait 15 minutes and try again." };
    const admin = await AdminModel.findOne({ email }).lean();
    const ok = await checkPassword(password, admin?.passwordHash ?? DUMMY);
    if (!admin || !ok) return { error: "Wrong email or password." };
    await startSession(String(admin._id), admin.sessionVersion);
  } catch (e) {
    console.error(e);
    return { error: "Couldn't reach the database. Check MONGODB_URI and SESSION_SECRET, then look at the server log." };
  }
  const next = str(form, "next");
  redirect(/^\/admin(\/[a-z0-9-]+){1,2}$/i.test(next) && next !== "/admin/login" ? next : "/admin");
}

export async function logout() {
  await endSession();
  redirect("/admin/login");
}

export async function changePassword(_p: FormState, form: FormData): Promise<FormState> {
  const me = await requireAdmin();
  const current = str(form, "current"), next = str(form, "next");
  if (!(await allow(`password:${me.id}`, 8, 15))) return { error: "Too many attempts. Wait 15 minutes and try again." };
  const admin = await AdminModel.findById(me.id).lean();
  if (!admin || !(await checkPassword(current, admin.passwordHash))) return { error: "Your current password is wrong." };
  const problem = passwordProblem(next);
  if (problem) return { error: problem };
  if (next !== str(form, "confirm")) return { error: "The new passwords don't match." };
  if (next === current) return { error: "Pick a password you aren't already using." };
  const updated = await AdminModel.findByIdAndUpdate(me.id,
    { $set: { passwordHash: await hashPassword(next) }, $inc: { sessionVersion: 1 } }, { returnDocument: "after" }).lean();
  await startSession(me.id, updated!.sessionVersion); // stay signed in here, sign out everywhere else
  return { ok: "Password changed. Every other device has been signed out." };
}

export async function changeEmail(_p: FormState, form: FormData): Promise<FormState> {
  const me = await requireAdmin();
  const email = str(form, "email").trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 200) return { error: "Check the email address." };
  if (!(await allow(`password:${me.id}`, 8, 15))) return { error: "Too many attempts. Wait 15 minutes and try again." };
  const admin = await AdminModel.findById(me.id).lean();
  if (!admin || !(await checkPassword(str(form, "current"), admin.passwordHash))) return { error: "Your current password is wrong." };
  await AdminModel.updateOne({ _id: me.id }, { $set: { email } });
  refreshAll();
  return { ok: `You now sign in with ${email}.` };
}

export async function saveProfile(_p: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = parseFields(profileFields, form);
  if (!parsed.ok) return { error: parsed.error };
  const before = (await ProfileModel.findOneAndUpdate({ key: "main" }, { $set: parsed.data }, { upsert: true, returnDocument: "before" }).lean()) as Record<string, unknown> | null;
  for (const f of fileFields(profileFields)) await swapFile(before?.[f.name], parsed.data[f.name]);
  refreshAll();
  return { ok: "Saved. The site is updated." };
}

export async function saveSite(_p: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  // The sections page and the wording page each send only their own fields.
  const parsed = parseFields(siteFields.filter((f) => form.has(f.name)), form);
  if (!parsed.ok) return { error: parsed.error };
  await SiteModel.updateOne({ key: "main" }, { $set: parsed.data }, { upsert: true });
  refreshAll();
  return { ok: "Saved. The site is updated." };
}

export async function saveItem(_p: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const key = str(form, "_collection"), once = /^[a-f0-9]{32}$/.exec(str(form, "_once"))?.[0];
  let id = str(form, "_id");
  if (!isCollection(key) || (id && !isId(id))) return { error: "Something is off with this form. Reload the page." };
  // The same new item sent twice (the reply to the first was lost): carry on with the first.
  if (!id && once) id = String((await Items[key].findOne({ once }).select("_id").lean())?._id ?? "");
  const { fields } = getConfig(key);
  const parsed = parseFields(fields, form);
  if (!parsed.ok) return { error: parsed.error };
  const data: Record<string, unknown> = { ...parsed.data, published: form.get("published") === "on" };

  if (key === "projects" || key === "pages" || key === "posts") {
    const base = slugify(String(data.slug || data.title)) || "page";
    let slug = base;
    for (let n = 2; await Items[key].exists({ slug, ...(id ? { _id: { $ne: id } } : {}) }); n++) slug = `${base}-${n}`;
    data.slug = slug;
  }

  if (key === "posts") data.date ||= new Date().toISOString().slice(0, 10);

  let before: Record<string, unknown> | null = null;
  if (id) {
    before = (await Items[key].findByIdAndUpdate(id, { $set: data }, { returnDocument: "before" }).lean()) as Record<string, unknown> | null;
    if (!before) return { error: "This was deleted in another tab." };
  } else {
    // New posts go to the top of the blog; everything else is added at the end.
    const step = key === "posts" ? -1 : 1;
    const edge = await Items[key].findOne().sort({ order: step === 1 ? -1 : 1 }).lean();
    await Items[key].create({ ...data, ...(once ? { once } : {}), order: Number(edge?.order ?? -step) + step });
  }
  for (const f of fileFields(fields)) await swapFile(before?.[f.name], data[f.name]);
  refreshAll();
  return { ok: "Saved. The site is updated.", go: `/admin/${key}` };
}

export async function deleteItem(form: FormData) {
  await requireAdmin();
  const key = str(form, "_collection"), id = str(form, "_id");
  if (!isCollection(key) || !isId(id)) return;
  const gone = (await Items[key].findByIdAndDelete(id).lean()) as Record<string, unknown> | null;
  if (gone) for (const f of fileFields(getConfig(key).fields)) await swapFile(gone[f.name], "");
  refreshAll();
  redirect(`/admin/${key}`);
}

export async function togglePublished(form: FormData) {
  await requireAdmin();
  const key = str(form, "_collection"), id = str(form, "_id");
  if (!isCollection(key) || !isId(id)) return;
  await Items[key].updateOne({ _id: id }, { $set: { published: form.get("to") === "on" } });
  refreshAll();
}

export async function moveItem(form: FormData) {
  await requireAdmin();
  const key = str(form, "_collection"), id = str(form, "_id");
  if (!isCollection(key) || !isId(id)) return;
  const ids = (await Items[key].find().sort({ order: 1, _id: 1 }).select("_id").lean()).map((d) => String(d._id));
  const from = ids.indexOf(id), to = from + (form.get("dir") === "up" ? -1 : 1);
  if (from < 0 || to < 0 || to >= ids.length) return;
  [ids[from], ids[to]] = [ids[to], ids[from]];
  await Items[key].bulkWrite(ids.map((_id, order) => ({ updateOne: { filter: { _id }, update: { $set: { order } } } })));
  refreshAll();
}

export async function markMessage(form: FormData) {
  await requireAdmin();
  const id = str(form, "_id");
  if (isId(id)) await MessageModel.updateOne({ _id: id }, { $set: { read: form.get("to") === "on" } });
  refreshAll();
}

export async function deleteMessage(form: FormData) {
  await requireAdmin();
  const id = str(form, "_id");
  if (isId(id)) await MessageModel.deleteOne({ _id: id });
  refreshAll();
}
