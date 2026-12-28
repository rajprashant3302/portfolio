import { requireAdmin } from "@/lib/auth";
import { getSite } from "@/lib/data";
import { siteFields } from "@/lib/collections";
import { ActionForm, Fields } from "@/components/admin-form";
import { saveSite } from "../../actions";

export default async function SitePage() {
  await requireAdmin();
  return (
    <>
      <h1 className="mb-2">Site text &amp; look</h1>
      <p className="mb-8 text-soft">Every heading, button and label on the public site.</p>
      <ActionForm action={saveSite} draft="site" submit="Save site"><Fields fields={siteFields.filter((f) => f.name !== "sections")} values={await getSite()} /></ActionForm>
    </>
  );
}
