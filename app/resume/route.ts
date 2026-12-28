import { after } from "next/server";
import { Readable } from "node:stream";
import { getProfile } from "@/lib/data";
import { isFileId, readFile } from "@/lib/files";
import { visit } from "@/lib/visits";
import { slugify } from "@/lib/validate";

// A stable address to share: always the latest resume. /resume?download saves it.
export async function GET(req: Request) {
  const profile = await getProfile();
  const file = isFileId(profile.resume) ? await readFile(profile.resume) : null;
  if (!file) return new Response("No resume has been uploaded yet.", { status: 404 });
  const count = await visit("resume").catch(() => null);
  if (count) after(() => count().catch(() => {}));
  const how = new URL(req.url).searchParams.has("download") ? "attachment" : "inline";
  return new Response(Readable.toWeb(file.stream()) as ReadableStream, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Length": String(file.size),
      "Content-Disposition": `${how}; filename="${slugify(profile.name) || "my"}-resume.pdf"`,
      "Cache-Control": "no-cache",
    },
  });
}
