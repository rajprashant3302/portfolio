import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { AdminModel, connect, hasDb } from "./db";

const COOKIE = "admin_session";
const DAYS = 7;

function secret() {
  const s = process.env.SESSION_SECRET ?? "";
  if (s.length < 32) throw new Error("SESSION_SECRET must be at least 32 characters. Generate one with: openssl rand -hex 32");
  return new TextEncoder().encode(s);
}

export async function startSession(id: string, version: number) {
  const token = await new SignJWT({ v: version })
    .setProtectedHeader({ alg: "HS256" }).setSubject(id).setIssuedAt().setExpirationTime(`${DAYS}d`).sign(secret());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: DAYS * 86400,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

/** The signed-in admin, or null. Checks the database, so a password change ends old sessions at once. */
export const getAdmin = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token || !hasDb()) return null;
  const key = secret();
  const claims = await jwtVerify(token, key, { algorithms: ["HS256"] }).then((r) => r.payload, () => null);
  if (!claims?.sub) return null;
  await connect();
  const admin = await AdminModel.findById(claims.sub).lean();
  if (!admin || admin.sessionVersion !== claims.v) return null;
  return { id: String(admin._id), email: admin.email };
});

/** Call first in every admin page and action. */
export async function requireAdmin() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}
