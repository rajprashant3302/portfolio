"use server";

import { z } from "zod";
import { MessageModel, allow, connect, hasDb } from "@/lib/db";
import { getSite } from "@/lib/data";
import { word } from "@/lib/collections";
import { clientIp } from "@/lib/request";

export type FormState = { ok?: string; error?: string; /** page to open next */ go?: string; /** never reached the server */ lost?: boolean } | null;

const Message = z.object({
  name: z.string().trim().min(1, "Add your name.").max(100, "That name is too long."),
  email: z.email("Check the email address.").max(200),
  message: z.string().trim().min(5, "Write a little more.").max(5000, "Keep it under 5,000 characters."),
});

export async function sendMessage(_prev: FormState, form: FormData): Promise<FormState> {
  if (form.get("website")) return { ok: "Sent. Thank you." }; // hidden field, only bots fill it
  const parsed = Message.safeParse({ name: form.get("name"), email: form.get("email"), message: form.get("message") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (!hasDb()) return { error: "The database isn't connected yet, so messages can't be saved." };
  try {
    await connect();
    if (!(await allow(`contact:${await clientIp()}`, 5, 60))) return { error: "That's a lot of messages. Try again in an hour." };
    await MessageModel.create(parsed.data);
    return { ok: word(await getSite(), "formDone") || "Sent." };
  } catch (e) {
    console.error(e);
    return { error: "Your message didn't send. Try again in a minute." };
  }
}
