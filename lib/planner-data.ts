import "server-only";
import { Schema } from "mongoose";
import { requireAdmin } from "./auth";
import { connect, definition, model } from "./db";
import { plain } from "./data";
import { planKinds, planner, type PlanKind, type PlannerData } from "./planner";

type Doc = Record<string, unknown>;
/** Kept in collections of their own, which no public page reads. */
export const Plans = Object.fromEntries(planKinds.map((k) => [k, model<Doc>(`plan_${k}`, () => new Schema(
  { ...definition(planner[k].fields), ...(k === "schedule" ? { done: { type: [String], default: [] }, skip: { type: [String], default: [] } } : {}), once: String },
  { timestamps: true, collection: `plan_${k}` },
))])) as Record<PlanKind, ReturnType<typeof model<Doc>>>;

const toPlan = (k: PlanKind, d: Doc) => ({ ...plain(planner[k].fields, d), id: String(d._id), ...(k === "schedule" ? { done: ((d.done as string[]) ?? []).map(String), skip: ((d.skip as string[]) ?? []).map(String) } : {}) });

/** Every read checks the login itself, so no page can show this by mistake. */
export async function getPlanner(): Promise<PlannerData> {
  await requireAdmin();
  await connect();
  const lists = await Promise.all(planKinds.map(async (k) => [k, (await Plans[k].find().sort({ _id: -1 }).limit(1000).lean()).map((d) => toPlan(k, d as Doc))]));
  return Object.fromEntries(lists) as PlannerData;
}
export async function getPlan(k: PlanKind, id: string): Promise<Doc | null> {
  await requireAdmin();
  if (!/^[a-f0-9]{24}$/.test(id)) return null;
  await connect();
  const d = await Plans[k].findById(id).lean();
  return d ? toPlan(k, d as Doc) : null;
}
