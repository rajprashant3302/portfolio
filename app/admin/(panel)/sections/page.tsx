import { requireAdmin } from "@/lib/auth";
import { getSite } from "@/lib/data";
import { siteFields } from "@/lib/collections";
import { ActionForm, Fields } from "@/components/admin-form";
import { saveSite } from "../../actions";

export default async function SectionsPage() {
  await requireAdmin();
  return (
    <>
      <h1 className="mb-6">Show or hide sections</h1>
      <ActionForm action={saveSite} draft="sections" submit="Save sections"><Fields fields={siteFields.filter((f) => f.name === "sections")} values={await getSite()} /></ActionForm>
    </>
  );
}
