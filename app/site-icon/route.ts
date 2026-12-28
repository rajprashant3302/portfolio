import sharp from "sharp";
import { getProfile, getSite } from "@/lib/data";
import { word } from "@/lib/collections";
import { isFileId, readBytes } from "@/lib/files";

const SIZES = [64, 180, 192];

/** A square around the face: at tab size a whole photo is only a smudge. */
async function face(photo: Buffer) {
  const { data: img, info: { width: W, height: H } } = await sharp(photo).rotate().resize({ width: 900, height: 900, fit: "inside" }).toBuffer({ resolveWithObject: true });
  const { data, info: { width: w, height: h } } = await sharp(img).resize({ width: 120, height: 120, fit: "inside" }).removeAlpha().toColourspace("srgb").raw().toBuffer({ resolveWithObject: true });
  // Skin of any shade falls in a narrow range of hue once brightness is set aside.
  const skin = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const [r, g, b] = data.subarray(i * 3, i * 3 + 3);
    const y = 0.299 * r + 0.587 * g + 0.114 * b, cb = 128 + 0.564 * (b - y), cr = 128 + 0.713 * (r - y);
    if (y > 35 && cb > 77 && cb < 127 && cr > 134 && cr < 175) skin[i] = 1;
  }
  // The face is the big patch nearest the top middle; arms and hands sit lower or to the side.
  let best = { score: 0, x: w / 2, top: h * 0.2, wide: w * 0.3 };
  for (let i = 0; i < w * h; i++) {
    if (!skin[i]) continue;
    const patch = [i]; skin[i] = 0;
    for (const at of patch) {
      const x = at % w;
      for (const n of [x > 0 ? at - 1 : -1, x < w - 1 ? at + 1 : -1, at - w, at + w]) if (n >= 0 && n < w * h && skin[n]) { skin[n] = 0; patch.push(n); }
    }
    const top = Math.floor(patch[0] / w), rows = new Map<number, number[]>();
    for (const at of patch) { const y = Math.floor(at / w); rows.set(y, [...(rows.get(y) ?? []), at % w]); }
    const spans = [...rows].sort((a, b) => a[0] - b[0]).map(([, xs]) => xs.length).slice(0, Math.max(4, Math.round(rows.size * 0.6)));
    const wide = Math.max(...spans), upper = patch.filter((at) => Math.floor(at / w) < top + wide * 1.2);
    const x = upper.reduce((sum, at) => sum + (at % w), 0) / upper.length;
    const score = patch.length * (1 - Math.abs(x / w - 0.5)) ** 2 * (1 - top / h) ** 2;
    if (patch.length > w * h * 0.004 && score > best.score) best = { score, x, top, wide };
  }
  const k = W / w, box = Math.round(Math.min(W, H, Math.max(best.wide * 1.85 * k, 150)));
  const at = (v: number, max: number) => Math.round(Math.min(max - box, Math.max(0, v)));
  return sharp(img).extract({ left: at(best.x * k - box / 2, W), top: at((best.top + best.wide * 0.42) * k - box / 2, H), width: box, height: box }).toBuffer();
}

export async function GET(req: Request) {
  const asked = Number(new URL(req.url).searchParams.get("s")), size = SIZES.includes(asked) ? asked : 64;
  const [p, site] = await Promise.all([getProfile(), getSite()]);
  const headers = { "Cache-Control": "public, max-age=86400" };
  const id = p.icon || p.photo;
  const source = isFileId(id) ? await readBytes(id) : null;
  if (source) {
    try {
      const square = p.icon ? await sharp(source).rotate().toBuffer() : await face(source);
      // Rounded for tabs; phones cut their own shape out of a full square.
      const mask = Buffer.from(`<svg width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${size === 180 ? 0 : size / 2}"/></svg>`);
      // A coloured edge keeps a dark photo visible on a dark tab bar.
      const ring = p.icon || size === 180 ? null : Buffer.from(`<svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size * 0.475}" fill="none" stroke="${word(site, "mainColor")}" stroke-width="${size * 0.05}"/></svg>`);
      const png = await sharp(square).resize(size, size, { fit: "cover" }).modulate({ brightness: p.icon ? 1 : 1.12 }).ensureAlpha().composite([...(ring ? [{ input: ring }] : []), { input: mask, blend: "dest-in" as const }]).png().toBuffer();
      return new Response(new Uint8Array(png), { headers: { ...headers, "Content-Type": "image/png" } });
    } catch { /* not a picture sharp can read: use the letter */ }
  }
  const letter = [...p.name.toUpperCase()].find((c) => /[\p{L}\p{N}]/u.test(c)) ?? "P";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="15" fill="${word(site, "mainColor")}"/><text x="32" y="46" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="40" fill="#fff">${letter}</text></svg>`;
  return new Response(svg, { headers: { ...headers, "Content-Type": "image/svg+xml" } });
}
