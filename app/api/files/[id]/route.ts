import { Readable } from "node:stream";
import sharp from "sharp";
import { getAdmin } from "@/lib/auth";
import { isFileId, readBytes, readFile } from "@/lib/files";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const file = isFileId(id) ? await readFile(id) : null;
  if (!file || (file.private && !(await getAdmin()))) return new Response("Not found", { status: 404 });
  // ?w=900 sends a smaller copy, so a phone photo isn't downloaded at full size.
  if (new URL(req.url).searchParams.get("w") === "900" && !file.private && /^image\/(jpeg|png|webp|avif)$/.test(file.type)) {
    const small = await sharp((await readBytes(id))!).rotate().resize({ width: 900, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer().catch(() => null);
    if (small) return new Response(new Uint8Array(small), { headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable", "Content-Security-Policy": "default-src 'none'; sandbox" } });
  }
  const headers: Record<string, string> = {
    "Content-Type": file.type,
    "Content-Length": String(file.size),
    "Cache-Control": file.private ? "private, no-store" : "public, max-age=31536000, immutable", // a new upload always gets a new id
  };
  if (file.type !== "application/pdf") headers["Content-Security-Policy"] = "default-src 'none'; sandbox";
  return new Response(Readable.toWeb(file.stream()) as ReadableStream, { headers });
}
