import "server-only";
import mongoose from "mongoose";
import { unzipSync, Zip, ZipPassThrough } from "fflate";
import { collectionKeys } from "./collections";
import { connect } from "./db";
import { planKinds } from "./planner";

const { EJSON } = mongoose.mongo.BSON;
/** Everything you wrote. The login stays out on purpose. */
export const SAVED = ["profile", "site", "messages", "visits", ...collectionKeys, ...planKinds.map((k) => `plan_${k}`)];

/** A zip, sent piece by piece so its size doesn't matter. */
export function backup() {
  const parts: Uint8Array[] = [];
  let failed: Error | null = null;
  const zip = new Zip((e, data) => { if (e) failed = e; else parts.push(data); });
  const put = (name: string, data: Uint8Array) => { const f = new ZipPassThrough(name); zip.add(f); f.push(data, true); };
  async function* pieces() {
    const db = (await connect()).connection.db!, text = new TextEncoder();
    for (const name of SAVED) {
      put(`data/${name}.json`, text.encode(EJSON.stringify(await db.collection(name).find().toArray(), undefined, 1, { relaxed: false })));
      yield* parts.splice(0);
    }
    const store = new mongoose.mongo.GridFSBucket(db, { bucketName: "uploads" }), files = await store.find({ "metadata.attached": true }).toArray();
    put("data/uploads.json", text.encode(EJSON.stringify(files.map(({ _id, filename, metadata }) => ({ _id, filename, metadata })), undefined, 1)));
    for (const f of files) {
      put(`files/${f._id}-${f.filename.replace(/[^\w.-]+/g, "_").slice(-80)}`, Buffer.concat(await store.openDownloadStream(f._id).toArray()));
      yield* parts.splice(0);
    }
    zip.end();
    yield* parts.splice(0);
    if (failed) throw failed;
  }
  const run = pieces();
  return new ReadableStream<Uint8Array>({ async pull(c) { try { const { value, done } = await run.next(); if (done) c.close(); else c.enqueue(value); } catch (e) { c.error(e); } } });
}

/** Puts a backup into the database. Anything that already has content is left alone. */
export async function restore(data: Uint8Array, say: (line: string) => void) {
  const zip = unzipSync(data), db = (await connect()).connection.db!;
  const read = (name: string) => (zip[`data/${name}.json`] ? (EJSON.parse(new TextDecoder().decode(zip[`data/${name}.json`])) as { _id: unknown }[]) : []);
  if (!zip["data/profile.json"]) throw new Error("That isn't a backup from this site.");
  const store = new mongoose.mongo.GridFSBucket(db, { bucketName: "uploads" });
  let added = 0;
  for (const f of read("uploads") as unknown as { _id: mongoose.mongo.ObjectId; filename: string; metadata: object }[]) {
    const entry = Object.keys(zip).find((n) => n.startsWith(`files/${f._id}-`));
    if (!entry || (await store.find({ _id: f._id }).hasNext())) continue;
    const up = store.openUploadStreamWithId(f._id, f.filename, { metadata: f.metadata });
    await new Promise<void>((ok, bad) => { up.on("finish", () => ok()); up.on("error", bad); up.end(Buffer.from(zip[entry])); });
    added++;
  }
  say(`files: added ${added}`);
  for (const name of SAVED) {
    const rows = read(name);
    if (!rows.length) continue;
    if (await db.collection(name).findOne()) { say(`${name}: already has content, skipped`); continue; }
    await db.collection(name).insertMany(rows as never[]);
    say(`${name}: added ${rows.length}`);
  }
}
