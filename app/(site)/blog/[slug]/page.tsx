import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPosts, getSite } from "@/lib/data";
import { word } from "@/lib/collections";
import { Cover, imageUrl } from "@/components/site/cover";
import { shareImage } from "@/lib/url";
import { Dots } from "@/components/site/dots";
import { Motion } from "@/components/site/motion";
import { Article, PostMeta } from "@/components/site/post";

type Props = { params: Promise<{ slug: string }> };

async function find(params: Props["params"]) {
  const [{ slug }, all] = await Promise.all([params, getPosts()]);
  const index = all.findIndex((p) => p.slug === slug);
  return { post: all[index], next: all.length > 1 ? all[(index + 1) % all.length] : null };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { post: p } = await find(params);
  if (!p) return {};
  return { title: p.title, description: p.summary, openGraph: { type: "article", publishedTime: p.date, title: p.title, description: p.summary, images: shareImage("blog", p.slug, p.title, p.summary, p.images) }, alternates: { canonical: `/blog/${p.slug}` } };
}

export default async function PostPage({ params }: Props) {
  const [{ post: p, next }, site] = await Promise.all([find(params), getSite()]);
  if (!p) notFound();
  return (
    <Motion watch={p.id}>
      <Dots />
      <article className="block page">
        <div className="intro">
          <div>
            <h1 className="title" data-split="now">{p.title}</h1>
            <p className="lead small" data-in>{p.summary}</p>
            <div className="post-tags" data-in>
              <PostMeta post={p} site={site} />
              {p.tags.length > 0 && <ul className="tech chips post-tags">{p.tags.map((t) => <li key={t}>{t}</li>)}</ul>}
            </div>
          </div>
          <div className="big-pic" data-tilt data-in>
            {p.images[0]
              ? <a href={imageUrl(p.images[0])} target="_blank" rel="noreferrer"><Cover src={p.images[0]} seed={p.title} alt={`Picture for ${p.title}`} /></a>
              : <Cover seed={p.title} />}
          </div>
        </div>
        <Article text={p.body} />
        {p.images.length > 1 && (
          <ul className="gallery">
            {p.images.slice(1).map((src, i) => (
              <li key={src} data-row>
                <a href={imageUrl(src)} target="_blank" rel="noreferrer">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={imageUrl(src)} alt={`${p.title}, picture ${i + 2}`} loading="lazy" referrerPolicy="no-referrer" />
                </a>
              </li>
            ))}
          </ul>
        )}
        {next && <Link className="next" href={`/blog/${next.slug}`}>{word(site, "blogNext")}<span>{next.title}</span></Link>}
      </article>
    </Motion>
  );
}
