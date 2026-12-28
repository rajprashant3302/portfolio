import "server-only";
import mongoose from "mongoose";
import { connect } from "./db";

type Meta = { contentType: string; attached: boolean; private?: boolean };

async function bucket() {
  const m = await connect();
  return new mongoose.mongo.GridFSBucket(m.connection.db!, { bucketName: "uploads" });
}
const oid = (id: string) => new mongoose.Types.ObjectId(id);
export const isFileId = (id: unknown): id is string => typeof id === "string" && /^[a-f0-9]{24}$/.test(id);

/** Decides the type from the bytes, never from what the browser claims. SVG is refused on purpose. */
export function sniff(b: Buffer): string | null {
  const ascii = (a: number, z: number) => b.subarray(a, z).toString("latin1");
  if (b.length < 12) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (ascii(1, 4) === "PNG" && b[0] === 0x89) return "image/png";
  if (ascii(0, 4) === "GIF8") return "image/gif";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  if (ascii(4, 12) === "ftypavif") return "image/avif";
  if (ascii(0, 5) === "%PDF-") return "application/pdf";
  return null;
}

export async function storeFile(data: Buffer, name: string, contentType: string, hidden = false) {
  const b = await bucket();
  // Uploads that never got saved with a form are cleared after a day.
  const stale = await b.find({ "metadata.attached": false, uploadDate: { $lt: new Date(Date.now() - 864e5) } }).toArray();
  await Promise.all(stale.map((f) => b.delete(f._id).catch(() => {})));
  const up = b.openUploadStream(name, { metadata: { contentType, attached: false, ...(hidden ? { private: true } : {}) } satisfies Meta });
  await new Promise<void>((ok, bad) => { up.on("finish", () => ok()); up.on("error", bad); up.end(data); });
  return up.id.toString();
}

export async function readFile(id: string) {
  const b = await bucket();
  const [file] = await b.find({ _id: oid(id) }).toArray();
  if (!file) return null;
  return {
    name: file.filename,
    size: file.length,
    type: (file.metadata as Meta | undefined)?.contentType ?? "application/octet-stream",
    private: (file.metadata as Meta | undefined)?.private === true,
    stream: () => b.openDownloadStream(file._id),
  };
}

export async function readBytes(id: string) {
  const file = await readFile(id);
  return file ? Buffer.concat(await file.stream().toArray()) : null;
}

/** After a save: keep the files now in use, delete the ones that were dropped. Links to other sites are ignored. */
export async function swapFile(before: unknown, after: unknown) {
  const m = await connect();
  const ids = (v: unknown) => (Array.isArray(v) ? v : [v]).filter(isFileId);
  const now = ids(after);
  if (now.length)
    await m.connection.db!.collection("uploads.files").updateMany({ _id: { $in: now.map(oid) } }, { $set: { "metadata.attached": true } });
  const b = await bucket();
  await Promise.all(ids(before).filter((id) => !now.includes(id)).map((id) => b.delete(oid(id)).catch(() => {})));
}
