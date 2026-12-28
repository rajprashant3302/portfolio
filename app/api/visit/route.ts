import { after } from "next/server";
import { z } from "zod";
import { visit } from "@/lib/visits";

const Shape = z.object({ path: z.string().max(120), from: z.string().max(500).optional() });
export async function POST(req: Request) {
  const origin = req.headers.get("origin"), host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  const body = Shape.safeParse(await req.json().catch(() => null));
  if (body.success && origin && URL.canParse(origin) && new URL(origin).host === host) {
    const count = await visit(body.data).catch(() => null);
    if (count) after(() => count().catch((e) => console.error("A visit wasn't counted:", (e as Error).message)));
  }
  return new Response(null, { status: 204 });
}
