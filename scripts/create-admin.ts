// npm run admin — creates the admin login, or resets it if you are locked out.
import readline from "node:readline";
import { Writable } from "node:stream";
import mongoose from "mongoose";
import { AdminModel, connect } from "../lib/db";
import { hashPassword, passwordProblem } from "../lib/password";

let hidden = false;
const out = new Writable({ write(c, _e, done) { if (!hidden) process.stdout.write(c); done(); } });
const rl = readline.createInterface({ input: process.stdin, output: out, terminal: process.stdin.isTTY });
const lines = rl[Symbol.asyncIterator]();
async function ask(q: string, secret = false) {
  process.stdout.write(q);
  hidden = secret;
  const { value } = await lines.next();
  hidden = false;
  if (secret) process.stdout.write("\n");
  return String(value ?? "");
}

async function main() {
  await connect();
  const email = (await ask("Admin email: ")).trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error("That doesn't look like an email address.");
  const password = await ask("Password (10+ characters, hidden while you type): ", true);
  const problem = passwordProblem(password);
  if (problem) throw new Error(problem);
  if ((await ask("Same password again: ", true)) !== password) throw new Error("The passwords don't match.");
  await AdminModel.findOneAndUpdate({ key: "main" }, { $set: { email, passwordHash: await hashPassword(password) }, $inc: { sessionVersion: 1 } }, { upsert: true });
  console.log(`Done. Sign in at /admin with ${email}`);
}
main().catch((e) => { console.error(e.message); process.exitCode = 1; }).finally(() => { rl.close(); return mongoose.disconnect(); });
