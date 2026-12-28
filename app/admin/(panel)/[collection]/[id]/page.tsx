import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getItem } from "@/lib/data";
import { getConfig, isCollection } from "@/lib/collections";
import { ActionForm, Fields, Tick } from "@/components/admin-form";
import { getPlan } from "@/lib/planner-data";
import { isPlan, planner } from "@/lib/planner";
import { saveItem } from "../../../actions";
import { savePlan } from "../../../planner-actions";

export default async function EditPage({ params }: { params: Promise<{ collection: string; id: string }> }) {
  await requireAdmin();
  const { collection: key, id } = await params;
  if (isPlan(key)) {
    const { label, singular, fields } = planner[key], fresh = id === "new", plan = fresh ? null : await getPlan(key, id);
    if (!fresh && !plan) notFound();
    return (
      <>
        <Link href={`/admin/${key}`} className="back">Back to {label.toLowerCase()}</Link>
        <h1 className="mt-1 mb-6">{plan ? String(plan.title) : `Add ${singular}`}</h1>
        <ActionForm key={id} action={savePlan} draft={`${key}:${id}`} submit={fresh ? `Add ${singular}` : "Save changes"}>
          <input type="hidden" name="_kind" value={key} />
          <input type="hidden" name="_id" value={fresh ? "" : id} />
          <Fields fields={fields} values={plan ?? {}} />
        </ActionForm>
      </>
    );
  }
  if (!isCollection(key)) notFound();
  const config = getConfig(key);
  const isNew = id === "new";
  const item = isNew ? null : await getItem(key, id);
  if (!isNew && !item) notFound();
  return (
    <>
      <Link href={`/admin/${key}`} className="back">Back to {config.label.toLowerCase()}</Link>
      <h1 className="mt-1 mb-6">{isNew ? `Add ${config.singular}` : String(item![config.titleField])}</h1>
      <ActionForm key={id} action={saveItem} draft={`${key}:${id}`} submit={isNew ? `Add ${config.singular}` : "Save changes"}>
        <input type="hidden" name="_collection" value={key} />
        <input type="hidden" name="_id" value={isNew ? "" : id} />
        <Fields fields={config.fields} values={item ?? {}} />
        <Tick name="published" label={config.states?.label ?? "Show on the site"} on={item?.published ?? true} />
      </ActionForm>
    </>
  );
}
