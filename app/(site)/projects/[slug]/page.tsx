import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProjects, getSite } from "@/lib/data";
import { word } from "@/lib/collections";
import { Cover, imageUrl } from "@/components/site/cover";
import { shareImage } from "@/lib/url";
import { Dots } from "@/components/site/dots";
import { Icon, SocialIcon, TechLogo } from "@/components/site/icons";
import { Motion } from "@/components/site/motion";
import { Prose } from "@/components/site/text";

type Props = { params: Promise<{ slug: string }> };

async function find(params: Props["params"]) {
  const [{ slug }, all] = await Promise.all([params, getProjects()]);
  const index = all.findIndex((p) => p.slug === slug);
  return { project: all[index], next: all.length > 1 ? all[(index + 1) % all.length] : null };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { project: p } = await find(params);
  if (!p) return {};
  return { title: p.title, description: p.summary, openGraph: { title: p.title, description: p.summary, images: shareImage("projects", p.slug, p.title, p.summary, p.images) }, alternates: { canonical: `/projects/${p.slug}` } };
}

export default async function ProjectPage({ params }: Props) {
  const [{ project: p, next }, site] = await Promise.all([find(params), getSite()]);
  if (!p) notFound();
  const w = (name: string) => word(site, name);
  const facts = [[w("yearLabel"), p.year], [w("roleLabel"), p.role]].filter(([, v]) => v);
  return (
    <Motion watch={p.id}>
      <Dots />
      <article className="block page">
        <div className="intro">
        <div>
        <h1 className="title" data-split="now">{p.title}</h1>
        <p className="lead" data-in>{p.summary}</p>
        <p className="btns" data-in>
          {p.liveUrl && w("projectLive") && <a className="btn solid" href={p.liveUrl} target="_blank" rel="noreferrer"><Icon name="open" />{w("projectLive")}</a>}
          {p.demoUrl && w("projectDemo") && <a className="btn" href={p.demoUrl} target="_blank" rel="noreferrer"><Icon name="play" />{w("projectDemo")}</a>}
          {p.repoUrl && w("projectCode") && <a className="btn" href={p.repoUrl} target="_blank" rel="noreferrer"><SocialIcon url={p.repoUrl} />{w("projectCode")}</a>}
          {p.links.map((l) => <a key={l.url} className="btn quiet" href={l.url} target="_blank" rel="noreferrer"><SocialIcon url={l.url} />{l.label}</a>)}
        </p>
        </div>
        <div className="big-pic" data-tilt data-in>
          {p.images[0]
            ? <a href={imageUrl(p.images[0])} target="_blank" rel="noreferrer"><Cover src={p.images[0]} seed={p.title} alt={`Picture of ${p.title}`} /></a>
            : <Cover seed={p.title} />}
        </div>
        </div>
        <div className="split">
          <dl>{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
            {p.tech.length > 0 && <div><dt>{w("techLabel")}</dt><dd><ul className="tech">{p.tech.map((t) => <li key={t}><TechLogo name={t} />{t}</li>)}</ul></dd></div>}
          </dl>
          <Prose text={p.body} />
        </div>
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
        {next && <Link className="next" href={`/projects/${next.slug}`}>{w("nextLabel")}<span>{next.title}</span></Link>}
      </article>
    </Motion>
  );
}
