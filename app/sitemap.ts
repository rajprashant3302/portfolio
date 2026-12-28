import type { MetadataRoute } from "next";
import { getPages, getPosts, getProjects } from "@/lib/data";
import { siteUrl } from "@/lib/url";

export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [projects, posts, pages] = await Promise.all([getProjects(), getPosts(), getPages()]);
  const at = (path: string) => ({ url: `${siteUrl()}${path}` });
  return [at(""), at("/projects"), ...projects.map((p) => at(`/projects/${p.slug}`)), ...(posts.length ? [at("/blog")] : []),
    ...posts.map((p) => ({ ...at(`/blog/${p.slug}`), ...(p.date ? { lastModified: p.date } : {}) })), ...pages.map((p) => at(`/p/${p.slug}`))];
}
