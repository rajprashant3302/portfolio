import { requireAdmin } from "@/lib/auth";
import { getProfile } from "@/lib/data";
import { profileFields } from "@/lib/collections";
import { ActionForm, Fields } from "@/components/admin-form";
import { saveProfile } from "../../actions";

export default async function ProfilePage() {
  await requireAdmin();
  const profile = await getProfile();
  return (
    <>
      <h1 className="mb-6">Profile &amp; resume</h1>
      <ActionForm action={saveProfile} draft="profile" submit="Save profile"><Fields fields={profileFields} values={profile} /></ActionForm>
    </>
  );
}
