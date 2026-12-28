import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/auth";
import { hasDb } from "@/lib/db";
import { LoginForm } from "./form";

export default async function LoginPage() {
  if (hasDb() && (await getAdmin())) redirect("/admin");
  return (
    <main className="signin">
      <div>
        <h1>Sign in</h1>
        <p className="mt-2 mb-7 text-soft">Edit your portfolio from any device.</p>
        {hasDb() ? <LoginForm /> : (
          <p>The database isn&apos;t connected. Set <code>MONGODB_URI</code> in <code>.env.local</code>, restart the server, then run <code>npm run admin</code>.</p>
        )}
        <Link href="/" className="back mt-4">Back to the site</Link>
      </div>
    </main>
  );
}
