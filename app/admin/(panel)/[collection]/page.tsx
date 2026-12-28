import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { listItems } from "@/lib/data";
import { getConfig, isCollection } from "@/lib/collections";
import { ConfirmDelete } from "@/components/admin-form";
import { Tracker, Week } from "@/components/planner";
import { getPlanner } from "@/lib/planner-data";
import { isPlan, planner } from "@/lib/planner";
import { deleteItem, moveItem, togglePublished } from "../../actions";

export default async function ListPage({ params }: { params: Promise<{ collection: string }> }) {
  await requireAdmin();
  const { collection: key } = await params;
  if (isPlan(key)) {
    const saved = await getPlanner();
    return (
      <>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <h1>{planner[key].label}</h1>
          <Link href={`/admin/${key}/new`} className="btn btn-main">Add {planner[key].singular}</Link>
        </div>
        {key === "schedule" ? <Week saved={saved} /> : <Tracker kind={key} saved={saved} />}
      </>
    );
  }
  if (!isCollection(key)) notFound();
  const config = getConfig(key);
  const items = await listItems(key);
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1>{config.label}</h1>
        <Link href={`/admin/${key}/new`} className="btn btn-main">Add {config.singular}</Link>
      </div>
      {items.length === 0 && <p>{key === "posts" ? "No posts yet. Add your first one and it appears at /blog." : "Nothing here yet, so this section is hidden on your site."}</p>}
      <ul className="grid gap-3 empty:hidden">
        {items.map((item, i) => {
          const title = String(item[config.titleField]);
          const hidden = <><input type="hidden" name="_collection" value={key} /><input type="hidden" name="_id" value={item.id} /></>;
          const first = [item.images, item.cover, item.image, item.logo].flat().find((x): x is string => typeof x === "string" && x !== "");
          return (
            <li key={item.id} className="card flex flex-wrap items-center gap-x-4 gap-y-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {first && <img src={/^https?:/.test(first) ? first : `/api/files/${first}?w=900`} referrerPolicy="no-referrer" alt="" loading="lazy" className="thumb" />}
              <div className="relative min-w-0 flex-1 basis-44">
                <Link href={`/admin/${key}/${item.id}`} className="text-lg font-bold break-words after:absolute after:-inset-2 hover:underline">{title}</Link>
                {config.states && item.published && <span className="chip live ml-2">{config.states.on}</span>}
                {!item.published && <span className="chip off ml-2">{config.states?.off ?? "Hidden"}</span>}
                {item.featured === true && <span className="chip ml-2">Featured</span>}
                {config.subField && <p className="line-clamp-2 break-words text-soft">{String(item[config.subField] ?? "")}</p>}
              </div>
              <div className="actions">
                <form action={moveItem} className="flex">{hidden}
                  <button name="dir" value="up" disabled={i === 0} className="btn quiet" aria-label={`Move ${title} up`}>↑</button>
                  <button name="dir" value="down" disabled={i === items.length - 1} className="btn quiet" aria-label={`Move ${title} down`}>↓</button>
                </form>
                <form action={togglePublished}>{hidden}<button name="to" value={item.published ? "off" : "on"} className="btn quiet">{config.states ? `Make ${(item.published ? config.states.off : config.states.on).toLowerCase()}` : item.published ? "Hide" : "Show"}</button></form>
                <Link href={`/admin/${key}/${item.id}`} className="btn quiet">Edit</Link>
                <ConfirmDelete action={deleteItem} hidden={{ _collection: key, _id: item.id }} what={title} />
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
