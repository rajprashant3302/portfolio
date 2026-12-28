// npm run restore -- backup.zip   Fills an empty database from a backup. Never overwrites.
import { readFileSync } from "node:fs";
import mongoose from "mongoose";
import { restore } from "../lib/backup";

async function main() {
  const file = process.argv[2];
  if (!file) throw new Error("Say which file: npm run restore -- portfolio-backup.zip");
  await restore(readFileSync(file), console.log);
  console.log("Done. Run npm run admin if this database has no login yet.");
}
main().catch((e) => { console.error(e.message); process.exitCode = 1; }).finally(() => mongoose.disconnect());
