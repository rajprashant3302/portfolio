import { requireAdmin } from "@/lib/auth";
import { listMessages } from "@/lib/data";
import { ConfirmDelete } from "@/components/admin-form";
import { deleteMessage, markMessage } from "../../actions";

export default async function MessagesPage() {
  await requireAdmin();
  const messages = await listMessages();
  return (
    <>
      <h1 className="mb-6">Messages</h1>
      {messages.length === 0 && <p>Nothing yet. Messages from the contact form on your site land here.</p>}
      <ul className="grid gap-3">
        {messages.map((m) => (
          <li key={m.id} className={`card grid gap-3 ${m.read ? "" : "border-red"}`}>
            <div className="flex flex-wrap justify-between gap-2">
              <p className="min-w-0"><strong>{m.name}</strong>{!m.read && " "}{!m.read && <span className="chip">New</span>}<br /><a className="break-all underline" href={`mailto:${m.email}`}>{m.email}</a></p>
              <time dateTime={m.at} className="text-soft">{new Date(m.at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" })} UTC</time>
            </div>
            <p className="whitespace-pre-wrap break-words">{m.message}</p>
            <div className="flex flex-wrap gap-2">
              <form action={markMessage}><input type="hidden" name="_id" value={m.id} /><button name="to" value={m.read ? "off" : "on"} className="btn">Mark {m.read ? "unread" : "read"}</button></form>
              <a className="btn btn-main" href={`mailto:${m.email}`}>Reply</a>
              <ConfirmDelete action={deleteMessage} hidden={{ _id: m.id }} what={`message from ${m.name}`} />
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
