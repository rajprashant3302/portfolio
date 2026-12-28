import type { Metadata } from "next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { getHome, getPages, getProfile } from "@/lib/data";
import { word } from "@/lib/collections";
import { homeImage } from "@/components/site/share";
import { Count } from "@/components/site/count";
import { siteUrl } from "@/lib/url";
import { hasDb } from "@/lib/db";
import { PageLoading } from "@/components/page-loading";
import { Nav } from "@/components/site/nav";
import { SocialIcon } from "@/components/site/icons";
import { liveSections } from "@/components/site/sections";
import "./site.css";

export async function generateMetadata(): Promise<Metadata> {
  const p = await getProfile();
  const title = p.seoTitle || (p.role ? `${p.name}, ${p.role}` : p.name);
  const description = p.seoDescription || p.headline;
  return { metadataBase: new URL(siteUrl()), title: { default: title, template: `%s · ${p.name}` }, description, openGraph: { title, description, type: "website", siteName: p.name, images: await homeImage() }, twitter: { card: "summary_large_image" }, ...(p.googleCode ? { verification: { google: p.googleCode.match(/content="([^"]+)"/)?.[1] ?? p.googleCode } } : {}) };
}

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [home, pages] = await Promise.all([getHome(), getPages()]);
  const { profile, site } = home;
  const links = [
    ...liveSections(home).filter((s) => s.menu).map((s) => ({ href: `/#${s.key}`, label: s.menu })),
    ...(word(site, "blogMenu") ? [{ href: "/blog", label: word(site, "blogMenu") }] : []),
    ...pages.filter((p) => p.inMenu).map((p) => ({ href: `/p/${p.slug}`, label: p.title })),
  ];
  const socials = [...profile.links, ...(profile.email ? [{ label: "Email", url: `mailto:${profile.email}` }] : [])];
  return (
    <div className="site" style={{ "--main-set": word(site, "mainColor"), "--spark": word(site, "sparkColor") } as React.CSSProperties}>
      <div className="ground" aria-hidden>{["main", "rose", "blue", "spark"].map((t) => <i key={t} data-tone={t} />)}</div>
      <a className="skip" href="#main">Skip to content</a>
      <Count />
      <PageLoading />
      {process.env.VERCEL && <SpeedInsights />}
      <Nav name={profile.name} links={links} />
      <main id="main">
        {!hasDb() && <p className="setup">Showing placeholder content. Add MONGODB_URI to .env.local to use your own.</p>}
        {children}
      </main>
      {socials.length > 0 && (
        <ul className="rail">
          {socials.slice(0, 7).map((l) => <li key={l.url}><a href={l.url} {...(l.url.startsWith("mailto:") ? {} : { target: "_blank", rel: "me noreferrer" })} aria-label={l.label}><SocialIcon url={l.url} /><span aria-hidden>{l.label}</span></a></li>)}
        </ul>
      )}
      <footer className="footer">
        <div>
          <p className="footer-name">{word(site, "footer") || profile.name}</p>
          {word(site, "copyright") && <p className="legal">{word(site, "copyright").replaceAll("{year}", String(new Date().getFullYear())).replaceAll("{name}", profile.name)}</p>}
        </div>
        {socials.length > 0 && <ul>{socials.map((l) => <li key={l.url}><a href={l.url} {...(l.url.startsWith("mailto:") ? {} : { target: "_blank", rel: "me noreferrer" })} aria-label={l.label} title={l.label}><SocialIcon url={l.url} /></a></li>)}</ul>}
      </footer>
    </div>
  );
}
