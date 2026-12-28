// npm run seed — loads placeholder content into empty collections. Never overwrites.
import mongoose from "mongoose";
import { Items, ProfileModel, connect } from "../lib/db";
import { collectionKeys, type CollectionKey } from "../lib/collections";
import * as s from "../lib/sample";

const rows: Record<CollectionKey, object[]> = { pages: [], posts: [], certifications: [], stats: s.sampleStats, projects: s.sampleProjects, achievements: s.sampleAchievements, skills: s.sampleSkills, experience: s.sampleExperience, education: s.sampleEducation };

async function main() {
  await connect();
  if (await ProfileModel.exists({})) console.log("profile: already has content, skipped");
  else { await ProfileModel.create({ ...s.sampleProfile }); console.log("profile: added"); }
  for (const k of collectionKeys) {
    if (await Items[k].exists({})) { console.log(`${k}: already has content, skipped`); continue; }
    if (!rows[k].length) continue;
    await Items[k].insertMany(rows[k].map((r, order) => ({ ...r, id: undefined, order })));
    console.log(`${k}: added ${rows[k].length}`);
  }
}
main().catch((e) => { console.error(e.message); process.exitCode = 1; }).finally(() => mongoose.disconnect());
