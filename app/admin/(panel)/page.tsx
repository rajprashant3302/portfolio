import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { countUnread, getProfile, listItems } from "@/lib/data";
import { collectionKeys, collections } from "@/lib/collections";
import { Today } from "@/components/planner";
import { getPlanner } from "@/lib/planner-data";
import { Unfinished } from "@/components/admin-draft";

export default async function Overview() {
  await requireAdmin();
  const [profile, plan, unread, ...lists] = await Promise.all([getProfile(), getPlanner(), countUnread(), ...collectionKeys.map((k) => listItems(k))]);
  const todo = [
    profile.name === "Your Name" && { href: "/admin/profile", text: "Add your name and introduction" },
    !profile.photo && { href: "/admin/profile", text: "Upload a photo" },
    !profile.resume && { href: "/admin/profile", text: "Upload your resume" },
    profile.links.length === 0 && { href: "/admin/profile", text: "Add your social links" },
  ].filter((t) => !!t);
  return (
    <div className="grid gap-6">
      <h1>Overview</h1>
      <Unfinished />
      <Today saved={plan} />
      {unread > 0 && <Link href="/admin/messages" className="notice font-bold">{unread} unread {unread === 1 ? "message" : "messages"} from your site</Link>}
      {todo.length > 0 && (
        <section className="notice">
          <h2>Missing from your site</h2>
          <ul className="grid">{todo.map((t) => <li key={t.text}><Link className="back" href={t.href}>{t.text}</Link></li>)}</ul>
        </section>
      )}
      <h2 className="group">Your site</h2>
      <ul className="tiles">
        {collectionKeys.map((k, i) => {
          const drafts = lists[i].filter((x) => !x.published).length;
          return (
            <li key={k} className="card">
              <div>
                <Link href={`/admin/${k}`} className="font-bold hover:underline">{collections[k].label}</Link>
                <p className="text-soft">{lists[i].length} total{drafts ? `, ${drafts} hidden` : ""}</p>
              </div>
              <Link href={`/admin/${k}/new`} className="btn" aria-label={`Add ${collections[k].singular}`}>Add</Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
