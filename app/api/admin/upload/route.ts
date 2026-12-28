import { getAdmin } from "@/lib/auth";
import { sniff, storeFile } from "@/lib/files";

const MAX = 4 * 1024 * 1024; // Vercel rejects request bodies above 4.5 MB
const bad = (error: string, status = 400) => Response.json({ error }, { status });

export async function POST(req: Request) {
  if (!(await getAdmin())) return bad("Your session has ended. Sign in again.", 401);
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== host) return bad("Request blocked.", 403);
  if (Number(req.headers.get("content-length") ?? 0) > MAX + 10_000) return bad("That file is over 4 MB.", 413);

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return bad("Choose a file first.");
  if (file.size > MAX) return bad("That file is over 4 MB.", 413);

  const data = Buffer.from(await file.arrayBuffer());
  const type = sniff(data);
  if (form?.get("kind") === "pdf") {
    if (type !== "application/pdf") return bad("That isn't a PDF.");
  } else if (!type?.startsWith("image/")) return bad("Use a JPG, PNG, WebP, AVIF or GIF image.");

  return Response.json({ id: await storeFile(data, file.name.slice(0, 120), type!, form?.get("private") === "1") });
}
