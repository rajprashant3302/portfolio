import { getAdmin } from "@/lib/auth";
import { backup } from "@/lib/backup";

export async function GET() {
  if (!(await getAdmin())) return new Response("Sign in first.", { status: 401 });
  return new Response(backup(), { headers: { "Content-Type": "application/zip", "Content-Disposition": `attachment; filename="portfolio-backup-${new Date().toISOString().slice(0, 10)}.zip"`, "Cache-Control": "no-store" } });
}
