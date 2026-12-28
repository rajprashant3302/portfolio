"use client";
import { startTransition, useState } from "react";
import { useSafeAction } from "@/components/admin-draft";
import { login } from "../actions";

export function LoginForm() {
  const [state, run, pending] = useSafeAction(login);
  const [show, setShow] = useState(false);
  return (
    <form action={run} className="grid gap-5"
      // Submitting by hand keeps the email in place after a wrong password.
      onSubmit={(e) => { e.preventDefault(); const d = new FormData(e.currentTarget); d.set("next", sessionStorage.getItem("admin:return") ?? ""); startTransition(() => run(d)); }}>
      <label className="grid gap-1.5 font-semibold">Email<input className="input" name="email" type="email" autoComplete="username" autoCapitalize="none" spellCheck={false} enterKeyHint="next" required /></label>
      <div className="grid gap-1.5">
        <label htmlFor="password" className="font-semibold">Password</label>
        <div className="relative">
          <input id="password" className="input pr-20" name="password" type={show ? "text" : "password"} autoComplete="current-password" autoCapitalize="none" spellCheck={false} enterKeyHint="go" required />
          <button type="button" className="absolute inset-y-0 right-0 cursor-pointer px-4 font-semibold text-red" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"}>{show ? "Hide" : "Show"}</button>
        </div>
      </div>
      <p role="alert" className="font-semibold text-danger empty:hidden">{state?.lost ? `${state.error} Try again when you're back.` : state?.error}</p>
      <button type="submit" className="btn btn-main" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}
