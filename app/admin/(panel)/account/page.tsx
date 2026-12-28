import { requireAdmin } from "@/lib/auth";
import { ActionForm } from "@/components/admin-form";
import { changeEmail, changePassword } from "../../actions";

export default async function AccountPage() {
  const me = await requireAdmin();
  return (
    <div className="grid max-w-lg gap-14">
      <section>
        <h1 className="mb-2">Change password</h1>
        <p className="mb-6 text-soft">Changing it signs out every other device.</p>
        <ActionForm action={changePassword} submit="Change password" resetOnOk>
          <input type="hidden" name="username" autoComplete="username" value={me.email} readOnly />
          <label className="grid gap-1.5 font-semibold">Current password<input className="input" name="current" type="password" autoComplete="current-password" required /></label>
          <label className="grid gap-1.5 font-semibold">New password<input className="input" name="next" type="password" autoComplete="new-password" minLength={10} required /><span className="text-sm font-normal text-soft">At least 10 characters.</span></label>
          <label className="grid gap-1.5 font-semibold">New password again<input className="input" name="confirm" type="password" autoComplete="new-password" minLength={10} required /></label>
        </ActionForm>
      </section>
      <section>
        <h2 className="mb-6">Sign-in email</h2>
        <ActionForm action={changeEmail} submit="Change email">
          <label className="grid gap-1.5 font-semibold">Email<input className="input" name="email" type="email" defaultValue={me.email} required /></label>
          <label className="grid gap-1.5 font-semibold">Current password<input className="input" name="current" type="password" autoComplete="current-password" required /></label>
        </ActionForm>
      </section>
      <section className="grid justify-items-start gap-3">
        <h2>Backup</h2>
        <p className="text-soft">One zip file with everything you&apos;ve added: site content, planner, messages, pictures and resumes. Your password isn&apos;t in it. Keep it somewhere private.</p>
        <a className="btn" href="/api/admin/backup" download>Download backup</a>
      </section>
    </div>
  );
}
