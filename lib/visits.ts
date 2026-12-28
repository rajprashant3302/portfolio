import "server-only";
import { createHmac } from "node:crypto";
import { Schema } from "mongoose";
import { cookies, headers } from "next/headers";
import { getAdmin } from "./auth";
import { allow, connect, hasDb, model } from "./db";
import { getPages, getPosts, getProjects } from "./data";
import { clientIp } from "./request";

type Count = { _id: string; day: string; kind: "visitor" | "view" | "from" | "resume"; key: string; count: number };
/** Only daily totals are kept: no cookies, no addresses, nothing about a single person. */
export const VisitModel = model<Count>("visits", () => new Schema({ _id: String, day: { type: String, index: true }, kind: String, key: String, count: Number }, { collection: "visits" }));
// A scrambled mark that lasts a day, so one person counts once. It can't be turned back into an address.
const SeenModel = model<{ _id: string; expiresAt: Date }>("visits_seen", () => new Schema({ _id: String, expiresAt: { type: Date, expires: 0 } }, { collection: "visits_seen" }));

export const today = () => new Date().toLocaleDateString("en-CA", { timeZone: process.env.SITE_TZ || "Asia/Kolkata" });
const add = (day: string, kind: Count["kind"], key: string) => VisitModel.updateOne({ _id: `${day}|${kind}|${key}` }, { $inc: { count: 1 }, $setOnInsert: { day, kind, key } }, { upsert: true });

async function real(path: string) {
  if (["/", "/projects", "/blog"].includes(path)) return true;
  const [, kind, slug] = /^\/(projects|blog|p)\/([a-z0-9-]{1,90})$/.exec(path) ?? [];
  const list = kind === "projects" ? await getProjects() : kind === "blog" ? await getPosts() : kind === "p" ? await getPages() : [];
  return list.some((x) => x.slug === slug);
}

/** Reads what it needs from the request at once; the returned function does the counting afterwards. */
export async function visit(what: { path: string; from?: string } | "resume") {
  const agent = (await headers()).get("user-agent") ?? "", ip = await clientIp();
  if (!hasDb() || !agent || /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|headless|lighthouse|curl|wget|python|node/i.test(agent)) return null;
  if ((await cookies()).has("admin_session") && (await getAdmin())) return null; // your own visits don't count
  return async () => {
    await connect();
    const day = today(), who = createHmac("sha256", process.env.SESSION_SECRET ?? "").update(`${day}|${ip}|${agent}`).digest("base64url").slice(0, 24);
    if (!(await allow(`visit:${who}`, 120, 10))) return;
    const first = (tag: string) => SeenModel.create({ _id: `${who}${tag}`, expiresAt: new Date(Date.now() + 2 * 864e5) }).then(() => true, (e) => { if (e?.code === 11000) return false; throw e; });
    if (what === "resume") { if (await first(":resume")) await add(day, "resume", "all"); return; }
    if (!(await real(what.path))) return;
    await add(day, "view", what.path);
    if (await first("")) {
      await add(day, "visitor", "all");
      const host = what.from && URL.canParse(what.from) ? new URL(what.from).hostname.replace(/^www\./, "").slice(0, 80) : "";
      await add(day, "from", host || "direct");
    }
  };
}
