/** The public address: SITE_URL if set, otherwise what Vercel gives. */
export const siteUrl = () => (process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")).replace(/\/+$/, "");

/** The tab icon's address. Raise the number when the way it is drawn changes: browsers keep the old picture otherwise. */
export const iconUrl = (size: number, p?: { icon: string; photo: string; name: string } | null) => `/site-icon?s=${size}&v=3-${encodeURIComponent(p?.icon || p?.photo || p?.name.slice(0, 1) || "0")}`;

/** The link preview picture. The address changes with its content, so apps fetch the new one. */
export function shareImage(kind: "home" | "projects" | "blog", slug: string, ...content: unknown[]) {
  let h = 5381;
  for (const c of JSON.stringify(content)) h = (Math.imul(h, 33) ^ c.charCodeAt(0)) >>> 0;
  return [{ url: `/share-image?kind=${kind}${slug ? `&slug=${encodeURIComponent(slug)}` : ""}&v=${h.toString(36)}`, width: 1200, height: 630, type: "image/jpeg" }];
}

/** Structured data for search engines, safe inside a script tag. */
export const jsonLd = (data: object) => ({ __html: JSON.stringify(data).replace(/</g, "\\u003c") });
