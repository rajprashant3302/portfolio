import { requireAdmin } from "@/lib/auth";
import { connect } from "@/lib/db";
import { getPages, getPosts, getProjects } from "@/lib/data";
import { addDays } from "@/lib/planner";
import { today, VisitModel } from "@/lib/visits";
import { Visitors } from "@/components/visitors";

export default async function VisitorsPage() {
  await requireAdmin();
  await connect();
  const last = today(), first = addDays(last, -89);
  const [rows, ...lists] = await Promise.all([VisitModel.find({ day: { $gte: first } }).lean(), getProjects(), getPosts(), getPages()]);
  const names = Object.fromEntries([["/", "Home page"], ["/projects", "All projects"], ["/blog", "Blog"], ...lists.flatMap((l, i) => l.map((x) => [`/${["projects", "blog", "p"][i]}/${x.slug}`, x.title]))]);
  return (
    <>
      <h1 className="mb-6">Visitors</h1>
      <Visitors last={last} names={names} rows={rows.map(({ day, kind, key, count }) => ({ day, kind, key, count }))} />
    </>
  );
}
