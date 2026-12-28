import type { Metadata } from "next";
import Link from "next/link";
import { getPosts, getSite } from "@/lib/data";
import { word } from "@/lib/collections";
import { Cover } from "@/components/site/cover";
import { Dots } from "@/components/site/dots";
import { Icon } from "@/components/site/icons";
import { Motion } from "@/components/site/motion";
import { PostMeta } from "@/components/site/post";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSite();
  return { title: word(site, "blogTitle") || "Blog", alternates: { canonical: "/blog" }, ...(word(site, "blogIntro") ? { description: word(site, "blogIntro") } : {}) };
}

export default async function Blog() {
  const [posts, site] = await Promise.all([getPosts(), getSite()]);
  const w = (name: string) => word(site, name);
  return (
    <Motion watch={posts.map((p) => p.id).join()}>
      <Dots />
      <section className="block page">
        <h1 className="title" data-split="now">{w("blogTitle") || "Blog"}</h1>
        {w("blogIntro") && <p className="lead" data-in>{w("blogIntro")}</p>}
        {posts.length === 0 && <p className="lead" data-in>{w("blogEmpty")}</p>}
        <ul className="grid posts">
          {posts.map((p) => (
            <li key={p.id} data-row>
              <Link href={`/blog/${p.slug}`}>
                <div data-tilt><Cover src={p.images[0]} seed={p.title} /></div>
                <PostMeta post={p} site={site} />
                <h2>{p.title}</h2>
              </Link>
              <p>{p.summary}</p>
              {w("blogOpen") && <Link className="more" href={`/blog/${p.slug}`} aria-label={`${w("blogOpen")}: ${p.title}`}>{w("blogOpen")}<Icon name="arrow" /></Link>}
            </li>
          ))}
        </ul>
      </section>
    </Motion>
  );
}
