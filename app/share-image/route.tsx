import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { getPosts, getProfile, getProjects, getSite } from "@/lib/data";
import { word } from "@/lib/collections";
import { isFileId, readBytes } from "@/lib/files";

const W = 1200, H = 630;
const font = (file: string) => readFile(join(process.cwd(), "assets/fonts", file));

/** Dark ground, and a rough frame of blocks around the picture, like the one on the site. */
function backdrop(pic: { x: number; y: number; w: number; h: number } | null, main: string, spark: string) {
  let seed = 41;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const s = 15, out: string[] = [], r = pic ?? { x: 860, y: 190, w: 250, h: 250 };
  for (let x = r.x - 60; x < r.x + r.w + 60; x += s) for (let y = r.y - 60; y < r.y + r.h + 60; y += s) {
    const d = Math.max(r.x - x - s, x - r.x - r.w, r.y - y - s, y - r.y - r.h);
    if (pic ? d < 6 || (d > 34 && rnd() > 0.45) : rnd() > 0.62) continue;
    out.push(`<rect x="${x + 3}" y="${y + 4}" width="${s - 1}" height="${s - 1}" fill="#0007"/><rect x="${x}" y="${y}" width="${s - 1}" height="${s - 1}" rx="2" fill="${rnd() > 0.9 ? spark : main}"/><rect x="${x}" y="${y}" width="${s - 1}" height="3" rx="1" fill="#fff" opacity="${(0.12 + rnd() * 0.2).toFixed(2)}"/>`);
  }
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><radialGradient id="a" cx="82%" cy="45%" r="62%"><stop offset="0" stop-color="${main}" stop-opacity=".42"/><stop offset="1" stop-color="${main}" stop-opacity="0"/></radialGradient></defs><rect width="100%" height="100%" fill="#110a1b"/><rect width="100%" height="100%" fill="url(#a)"/>${out.join("")}</svg>`);
}

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams, kind = q.get("kind"), slug = q.get("slug") ?? "";
  const [p, site] = await Promise.all([getProfile(), getSite()]);
  const item = kind === "projects" ? (await getProjects()).find((x) => x.slug === slug) : kind === "blog" ? (await getPosts()).find((x) => x.slug === slug) : null;
  const title = item?.title ?? p.name, text = item ? item.summary : p.role || p.headline, foot = item ? p.name : p.role ? p.headline : "";
  const src = item ? item.images.find(isFileId) : p.photo;
  const bytes = isFileId(src) ? await readBytes(src) : null;
  // A project picture keeps its own proportions, so nothing is cut off at the sides.
  const size = item && bytes ? await sharp(bytes).rotate().toBuffer({ resolveWithObject: true }).then((r) => r.info, () => null) : null;
  const tall = size ? Math.round(Math.min(330, Math.max(200, (430 * size.height) / size.width))) : 260;
  const box = item ? { x: 690, y: Math.round((H - tall) / 2), w: 430, h: tall } : { x: 780, y: 105, w: 330, h: 420 };
  let picture = bytes && await sharp(bytes).rotate().resize(box.w, box.h, { fit: "cover", position: item ? "top" : "centre" }).png().toBuffer().catch(() => null);
  picture ||= null;
  const base = await sharp(backdrop(picture ? box : null, word(site, "mainColor"), word(site, "sparkColor")))
    .composite(picture ? [{ input: picture, left: box.x, top: box.y }] : []).png().toBuffer();

  const short = (s: string, n: number) => (s.length > n ? `${s.slice(0, n).replace(/\s+\S*$/, "")}…` : s);
  const [display, body] = await Promise.all([font("dela-gothic-one-latin-400-normal.woff"), font("familjen-grotesk-latin-600-normal.woff")]);
  const words = new ImageResponse(
    <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", width: 610, height: H, paddingLeft: 70, color: "#f8f1e6", fontFamily: "Body" }}>
      <div style={{ display: "flex", fontFamily: "Display", fontSize: title.length > 40 ? 46 : title.length > 16 ? 60 : 82, lineHeight: 1.08 }}>{short(title, 90)}</div>
      {text && <div style={{ display: "flex", marginTop: 26, fontSize: 34, lineHeight: 1.3 }}>{short(text, 120)}</div>}
      {foot && <div style={{ display: "flex", marginTop: 24, fontSize: 25, lineHeight: 1.35, color: "#c0b4c6" }}>{short(foot, 110)}</div>}
    </div>,
    { width: 610, height: H, fonts: [{ name: "Display", data: display }, { name: "Body", data: body }] },
  );
  const image = await sharp(base).composite([{ input: Buffer.from(await words.arrayBuffer()), left: 0, top: 0 }]).jpeg({ quality: 86 }).toBuffer(); // small enough for WhatsApp
  return new Response(new Uint8Array(image), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=86400" } });
}
