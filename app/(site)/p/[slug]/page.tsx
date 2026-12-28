import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPages } from "@/lib/data";
import { Cover } from "@/components/site/cover";
import { homeImage } from "@/components/site/share";
import { Dots } from "@/components/site/dots";
import { Motion } from "@/components/site/motion";
import { Prose } from "@/components/site/text";

type Props = { params: Promise<{ slug: string }> };
const find = async (params: Props["params"]) => { const [{ slug }, all] = await Promise.all([params, getPages()]); return all.find((p) => p.slug === slug); };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await find(params);
  return p ? { title: p.title, description: p.intro, openGraph: { title: p.title, description: p.intro, images: await homeImage() }, alternates: { canonical: `/p/${p.slug}` } } : {};
}

export default async function CustomPage({ params }: Props) {
  const p = await find(params);
  if (!p) notFound();
  return (
    <Motion watch={p.id}>
      <Dots />
      <article className="block page">
        <h1 className="title" data-split="now">{p.title}</h1>
        {p.intro && <p className="lead" data-in>{p.intro}</p>}
        {p.cover && <div className="big-pic" data-in><Cover src={p.cover} seed={p.title} /></div>}
        <Prose text={p.body} />
      </article>
    </Motion>
  );
}
