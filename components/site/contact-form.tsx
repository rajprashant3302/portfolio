"use client";
import { startTransition, useActionState, useEffect, useRef } from "react";
import { sendMessage } from "@/app/actions";

export function ContactForm({ labels }: { labels: { name: string; email: string; message: string; button: string } }) {
  const [state, run, pending] = useActionState(sendMessage, null);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state?.ok) form.current?.reset(); }, [state]);
  return (
    <form ref={form} className="form" action={run}
      onSubmit={(e) => { e.preventDefault(); const d = new FormData(e.currentTarget); startTransition(() => run(d)); }}>
      <label>{labels.name}<input name="name" autoComplete="name" maxLength={100} required /></label>
      <label>{labels.email}<input name="email" type="email" autoComplete="email" maxLength={200} required /></label>
      <label>{labels.message}<textarea name="message" rows={5} minLength={5} maxLength={5000} required /></label>
      <input className="trap" name="website" tabIndex={-1} autoComplete="off" aria-hidden />
      <button className="btn solid" disabled={pending}>{pending ? "Sending…" : labels.button}</button>
      <p role="status" aria-live="polite" className={state?.error ? "bad" : ""}>{!pending && (state?.error ?? state?.ok)}</p>
    </form>
  );
}
