import bcrypt from "bcryptjs";

export function passwordProblem(p: string): string | null {
  if (p.length < 10) return "Use at least 10 characters.";
  if (new TextEncoder().encode(p).length > 72) return "Use 72 characters or fewer.";
  return null;
}
export const hashPassword = (p: string) => bcrypt.hash(p, 12);
export const checkPassword = (p: string, hash: string) => bcrypt.compare(p, hash);
