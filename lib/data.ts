import "server-only";
import { cache } from "react";
import { Items, MessageModel, ProfileModel, SiteModel, connect, hasDb } from "./db";
import { collections, profileFields, siteFields, type Achievement, type Certification, type CollectionKey, type CustomPage, type SectionSetting, type SiteText, type Stat, type Education, type Experience, type Field, type Item, type Post, type Profile, type Project, type Skill } from "./collections";
import { cleanSections, emptyValue } from "./validate";
import type { Repeat, Step } from "./planner";
import * as sample from "./sample";

// Mongo documents -> plain objects that are safe to hand to client components.
export function plain(fields: Field[], doc: Record<string, unknown> | null) {
  const out: Record<string, unknown> = {};
  for (const f of fields) {
    const v = doc?.[f.name] ?? emptyValue(f);
    out[f.name] = f.type === "tags" || f.type === "gallery" ? (v as string[]).map(String)
      : f.type === "links" ? (v as { label: string; url: string }[]).map(({ label, url }) => ({ label, url }))
      : f.type === "timeline" ? (v as Step[]).map(({ id, date, time, label, done }) => ({ id, date, time, label, done: done === true }))
      : f.type === "repeat" ? (({ mode, date, until, days }: Repeat) => ({ mode: mode ?? "once", date: date ?? "", until: until ?? "", days: (days ?? []).map(Number) }))(v as Repeat)
      : f.type === "sections" ? cleanSections(v as SectionSetting[]) : v;
  }
  return out;
}
const toItem = (key: CollectionKey, d: Record<string, unknown>): Item =>
  ({ ...plain(collections[key].fields, d), id: String(d._id), published: d.published !== false });

export async function listItems(key: CollectionKey, onlyPublished = false) {
  await connect();
  const docs = await Items[key].find(onlyPublished ? { published: true } : {}).sort({ order: 1, _id: 1 }).lean();
  return docs.map((d) => toItem(key, d as Record<string, unknown>));
}
export async function getItem(key: CollectionKey, id: string) {
  if (!/^[a-f0-9]{24}$/.test(id)) return null;
  await connect();
  const d = await Items[key].findById(id).lean();
  return d ? toItem(key, d as Record<string, unknown>) : null;
}

export const getProfile = cache(async (): Promise<Profile> => {
  if (!hasDb()) return sample.sampleProfile;
  await connect();
  const d = (await ProfileModel.findOne({ key: "main" }).lean()) as Record<string, unknown> | null;
  const profile = plain(profileFields, d) as unknown as Profile;
  return { ...profile, name: profile.name || "Your Name" };
});

export const getSite = cache(async (): Promise<SiteText> => {
  if (!hasDb()) return plain(siteFields, null) as SiteText;
  await connect();
  return plain(siteFields, (await SiteModel.findOne({ key: "main" }).lean()) as Record<string, unknown> | null) as SiteText;
});

export const getPages = cache(async () => (hasDb() ? ((await listItems("pages", true)) as unknown as CustomPage[]) : []));

export const getPosts = cache(async () => (hasDb() ? ((await listItems("posts", true)) as unknown as Post[]) : []));

export const getProjects = cache(async () =>
  hasDb() ? ((await listItems("projects", true)) as unknown as Project[]) : sample.sampleProjects);

export const getHome = cache(async () => {
  const [profile, projects, site] = await Promise.all([getProfile(), getProjects(), getSite()]);
  if (!hasDb()) return {
    profile, projects, site, stats: sample.sampleStats, achievements: sample.sampleAchievements, skills: sample.sampleSkills,
    experience: sample.sampleExperience, education: sample.sampleEducation, certifications: [] as Certification[],
  };
  const [stats, achievements, skills, experience, education, certifications] = await Promise.all(
    (["stats", "achievements", "skills", "experience", "education", "certifications"] as const).map((k) => listItems(k, true)));
  return {
    profile, projects, site, stats: stats as unknown as Stat[],
    achievements: achievements as unknown as Achievement[], skills: skills as unknown as Skill[],
    experience: experience as unknown as Experience[], education: education as unknown as Education[],
    certifications: certifications as unknown as Certification[],
  };
});

export async function listMessages() {
  await connect();
  const docs = await MessageModel.find().sort({ createdAt: -1 }).limit(200).lean();
  return docs.map((m) => ({ id: String(m._id), name: m.name, email: m.email, message: m.message, read: m.read, at: m.createdAt.toISOString() }));
}
export async function countUnread() {
  await connect();
  return MessageModel.countDocuments({ read: false });
}
