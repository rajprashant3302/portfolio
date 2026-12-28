import type { Metadata } from "next";
import Link from "next/link";
import { getProjects, getSite } from "@/lib/data";
import { word } from "@/lib/collections";
import { Cover } from "@/components/site/cover";
import { Dots } from "@/components/site/dots";
import { Motion } from "@/components/site/motion";

export async function generateMetadata(): Promise<Metadata> {
  return { title: word(await getSite(), "projectsTitle") || "Projects", alternates: { canonical: "/projects" } };
}

export default async function AllProjects() {
  const [projects, site] = await Promise.all([getProjects(), getSite()]);
  return (
    <Motion watch={String(projects.length)}>
      <Dots />
      <section className="block page">
        <h1 className="title" data-split="now">{word(site, "projectsTitle") || "Projects"}</h1>
        <ul className="grid">
          {projects.map((p) => (
            <li key={p.id} data-row>
              <Link href={`/projects/${p.slug}`}>
                <div data-tilt><Cover src={p.images[0]} seed={p.title} /></div>
                <h2>{p.title}</h2>
              </Link>
              <p>{p.summary}</p>
            </li>
          ))}
        </ul>
      </section>
    </Motion>
  );
}
