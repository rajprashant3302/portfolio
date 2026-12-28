import "server-only";
import mongoose, { Schema, type Model, type SchemaDefinition } from "mongoose";
import { collections, collectionKeys, profileFields, siteFields, type CollectionKey, type Field } from "./collections";

const cache = globalThis as unknown as { _mongo?: Promise<typeof mongoose> };

export const hasDb = () => Boolean(process.env.MONGODB_URI);

export function connect() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set. Add it to .env.local and restart.");
  // A URI without a database name would silently land in Mongo's shared "test".
  const named = /^mongodb(\+srv)?:\/\/[^/]+\/[^?]/.test(uri);
  cache._mongo ??= mongoose.connect(uri, { serverSelectionTimeoutMS: 8000, ...(named ? {} : { dbName: "portfolio" }) }).catch((e) => {
    cache._mongo = undefined; // let the next request try again
    throw e;
  });
  return cache._mongo;
}

export function definition(fields: Field[]): SchemaDefinition {
  return Object.fromEntries(
    fields.map((f) => [
      f.name,
      f.type === "checkbox" ? { type: Boolean, default: false }
        : f.type === "tags" || f.type === "gallery" ? { type: [String], default: [] }
        : f.type === "links" ? { type: [{ _id: false, label: String, url: String }], default: [] }
        : f.type === "sections" ? { type: [{ _id: false, key: String, menu: String, show: Boolean }], default: undefined }
        : f.type === "timeline" ? { type: [{ _id: false, id: String, date: String, time: String, label: String, done: Boolean }], default: [] }
        : f.type === "repeat" ? { mode: String, date: String, until: String, days: { type: [Number], default: undefined } }
        : { type: String, default: f.default ?? "" },
    ]),
  );
}

type Doc = Record<string, unknown>;
export function model<T = Doc>(name: string, schema: () => Schema): Model<T> {
  return (mongoose.models[name] ?? mongoose.model(name, schema())) as unknown as Model<T>;
}

export const Items = Object.fromEntries(
  collectionKeys.map((k) => [
    k,
    model(k, () => new Schema(
      { ...definition(collections[k].fields), published: { type: Boolean, default: true }, order: { type: Number, default: 0 }, once: String },
      { timestamps: true, collection: k },
    )),
  ]),
) as Record<CollectionKey, Model<Doc>>;

export const ProfileModel = model("profile", () =>
  new Schema({ key: { type: String, default: "main", unique: true }, ...definition(profileFields) }, { timestamps: true, collection: "profile" }));

export const SiteModel = model("site", () =>
  new Schema({ key: { type: String, default: "main", unique: true }, ...definition(siteFields) }, { timestamps: true, collection: "site" }));

export type AdminDoc = { email: string; passwordHash: string; sessionVersion: number };
export const AdminModel = model<AdminDoc>("admin", () =>
  new Schema({
    key: { type: String, default: "main", unique: true }, // one admin only
    email: { type: String, required: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    sessionVersion: { type: Number, default: 1 },
  }, { timestamps: true, collection: "admin" }));

export type MessageDoc = { name: string; email: string; message: string; read: boolean; createdAt: Date };
export const MessageModel = model<MessageDoc>("messages", () =>
  new Schema({ name: String, email: String, message: String, read: { type: Boolean, default: false } }, { timestamps: true, collection: "messages" }));

const LimitModel = model<{ _id: string; count: number }>("ratelimits", () =>
  new Schema({ _id: String, count: Number, expiresAt: { type: Date, expires: 0 } }, { collection: "ratelimits" }));

/** Counts one attempt and returns false once `max` is passed in the current window. */
export async function allow(key: string, max: number, minutes: number) {
  const window = minutes * 60_000;
  const slot = Math.floor(Date.now() / window);
  const bump = () => LimitModel.findOneAndUpdate(
    { _id: `${key}:${slot}` },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((slot + 1) * window) } },
    { upsert: true, returnDocument: "after" },
  ).lean();
  const doc = await bump().catch((e) => {
    if (e?.code === 11000) return bump(); // two first attempts at once
    throw e;
  });
  return (doc?.count ?? 1) <= max;
}
