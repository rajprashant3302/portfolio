import type { Metadata } from "next";
import { jsonLd, siteUrl } from "@/lib/url";
import Link from "next/link";
import { Fragment } from "react";
import { getHome } from "@/lib/data";
import { word, type Project, type SectionKey, type SiteText, type Skill } from "@/lib/collections";
import { ContactForm } from "@/components/site/contact-form";
import { Cover } from "@/components/site/cover";
import { Motion } from "@/components/site/motion";
import { liveSections } from "@/components/site/sections";
import { Stage } from "@/components/site/stage";
import { Icon, SocialIcon, TechLogo } from "@/components/site/icons";
import { lines, paragraphs } from "@/components/site/text";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function Home() {
  const home = await getHome();
  const { profile: p, site, projects, stats, skills, experience, achievements, certifications, education } = home;
  const w = (name: string) => word(site, name);
  const featured = projects.filter((x) => x.featured);
  const shown = featured.length ? featured : projects;
  const [lead, ...rest] = paragraphs(p.bio);
  const live = liveSections(home);
  const resume = p.resume && (
    <>
      {w("resumeView") && <a className="btn" href="/resume" target="_blank"><Icon name="file" />{w("resumeView")}</a>}
      {w("resumeDownload") && <a className="btn quiet" href="/resume?download"><Icon name="download" />{w("resumeDownload")}</a>}
    </>
  );

  const parts: Record<SectionKey, React.ReactNode> = {
    about: (
      <section id="about" data-tone="rose" className={p.photo ? "block about" : "block half"} data-scene={p.photo ? "frame" : "globe"}>
        <Title text={w("aboutTitle")} />
        {p.photo && (
          <figure className="portrait" data-anchor>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/api/files/${p.photo}?w=900`} alt={p.name} data-tilt />
          </figure>
        )}
        <div className="about-text">
          {lead && <p className="lead">{lead}</p>}
          {rest.map((t, i) => <p key={i}>{t}</p>)}
          {resume && <p className="btns">{resume}</p>}
        </div>
      </section>
    ),
    stats: (
      <section id="stats" data-tone="spark" className="stats">
        <div className="stats-view">
          <Title text={w("statsTitle")} />
          <ul>{stats.map((s, i) => <li key={s.id} id={`stat-${i}`}><b>{s.value}</b> <span>{s.label}</span></li>)}</ul>
        </div>
        <div className="steps">{stats.map((s, i) => <div key={s.id} className="step" data-step={i} data-tone="spark" data-scene={`number:${s.value}`} />)}</div>
      </section>
    ),
    projects: (
      <section id="projects" data-tone="main" className="work" data-scene="rest" data-work>
        <div className="work-view">
          <Title text={w("projectsTitle")} />
          <div className="work-window">
            <ul className="track" data-track>
              {shown.map((x, i) => <Panel key={x.id} project={x} site={site} number={i + 1} />)}
              {w("projectsAll") && (
                <li className="panel last">
                  {w("moreTitle") && <h3>{w("moreTitle")}</h3>}
                  {w("moreText") && <p>{w("moreText")}</p>}
                  <Link className="btn solid" href="/projects">{w("projectsAll")}<Icon name="arrow" /></Link>
                </li>
              )}
            </ul>
          </div>
        </div>
      </section>
    ),
    skills: (
      <section id="skills" data-tone="blue" className="block stack" data-scene="rest">
        <Title text={w("skillsTitle")} />
        <div className="rows-of-tech">
          {pyramid(skills).map((row, i) => (
            <ul key={i} data-tiles>{row.map((s) => <li key={s.id} title={s.group || undefined}><span><TechLogo name={s.name} custom={s.logo} />{s.name}</span></li>)}</ul>
          ))}
        </div>
      </section>
    ),
    experience: (
      <section id="experience" data-tone="rose" className="block half" data-scene="helix">
        <Title text={w("experienceTitle")} />
        <ol className="line" data-line>
          <i aria-hidden />
          {experience.map((e) => (
            <li key={e.id}>
              {e.period && <p className="when">{e.period}</p>}
              <h3>{e.role}</h3>
              <p className="meta">{e.url ? <a href={e.url} target="_blank" rel="noreferrer">{e.company}</a> : e.company}{e.location && `, ${e.location}`}</p>
              {e.description && <ul className="points">{lines(e.description).map((t, i) => <li key={i}>{t}</li>)}</ul>}
            </li>
          ))}
        </ol>
      </section>
    ),
    achievements: (
      <section id="achievements" data-tone="spark" className="block half" data-scene="pyramid">
        <Title text={w("achievementsTitle")} />
        <ul className="rows">
          {achievements.map((a) => (
            <li key={a.id} data-row>
              <h3>{a.title}</h3>
              {(a.issuer || a.year) && <p className="meta">{[a.issuer, a.year].filter(Boolean).join(", ")}</p>}
              {a.description && <p>{a.description}</p>}
              {a.url && w("achievementLink") && <p><a href={a.url} target="_blank" rel="noreferrer" aria-label={`${w("achievementLink")}: ${a.title}`} className="with-icon"><SocialIcon url={a.url} />{w("achievementLink")}</a></p>}
            </li>
          ))}
        </ul>
      </section>
    ),
    certifications: (
      <section id="certifications" data-tone="main" className="block" data-scene="rest">
        <Title text={w("certificationsTitle")} />
        <ul className="certs">
          {certifications.map((c) => {
            const href = c.url || [c.file, c.image].filter(Boolean).map((id) => `/api/files/${id}`)[0];
            const body = (
              <>
                {c.image
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <span className="cert-pic"><img src={`/api/files/${c.image}`} alt="" loading="lazy" /></span>
                  : <Cover seed={c.title} />}
                <h3>{c.title}</h3>
                {(c.issuer || c.date) && <p className="meta">{[c.issuer, c.date].filter(Boolean).join(", ")}</p>}
                {c.credentialId && <p className="cert-id">{c.credentialId}</p>}
                {href && w("certificateLink") && <p className="cert-link"><Icon name="open" />{w("certificateLink")}</p>}
              </>
            );
            return <li key={c.id} data-row>{href ? <a href={href} target="_blank" rel="noreferrer" data-tilt>{body}</a> : <div data-tilt>{body}</div>}</li>;
          })}
        </ul>
      </section>
    ),
    education: (
      <section id="education" data-tone="blue" className="block half" data-scene="globe">
        <Title text={w("educationTitle")} />
        <ul className="rows">
          {education.map((e) => (
            <li key={e.id} data-row className="edu">
              <div><h3>{e.degree}</h3><p className="meta">{[e.school, e.period].filter(Boolean).join(", ")}</p></div>
              {e.score && <p className="score">{e.score}</p>}
              {e.description && <p className="wide">{e.description}</p>}
            </li>
          ))}
        </ul>
      </section>
    ),
    contact: (
      <section id="contact" data-tone="rose" className="block contact" data-scene={w("closingWord") ? `word:${w("closingWord")}` : "globe"}>
        <div>
          <Title text={w("contactTitle")} />
          {w("contactIntro") && <p className="lead small">{w("contactIntro")}</p>}
          {p.email && <p><a className="mail" href={`mailto:${p.email}`}><Icon name="mail" />{p.email}</a></p>}
          {p.links.length > 0 && <ul className="socials">{p.links.map((l) => <li key={l.url}><a href={l.url} target="_blank" rel="me noreferrer"><SocialIcon url={l.url} />{l.label}</a></li>)}</ul>}
        </div>
        <ContactForm labels={{ name: w("formName") || "Name", email: w("formEmail") || "Email", message: w("formMessage") || "Message", button: w("formButton") || "Send" }} />
      </section>
    ),
  };

  const mono = w("monogram");
  const titles = p.roles.length ? p.roles : [p.role].filter(Boolean);
  const watch = JSON.stringify([mono, Boolean(p.photo), live, stats.map((s) => s.value), shown.length, w("closingWord"), titles]);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd({
        "@context": "https://schema.org", "@type": "ProfilePage", mainEntity: {
          "@type": "Person", name: p.name, url: siteUrl(), ...(p.role ? { jobTitle: p.role } : {}), description: p.seoDescription || p.headline,
          ...(p.photo ? { image: `${siteUrl()}/api/files/${p.photo}?w=900` } : {}), sameAs: p.links.map((l) => l.url).filter((u) => /^https?:/.test(u)),
          knowsAbout: skills.map((s) => s.name), alumniOf: education.map((e) => ({ "@type": "EducationalOrganization", name: e.school })),
        },
      })} />
      <Stage watch={watch} />
      <Motion watch={watch}>
        <section className="hero" data-tone="main" data-scene={`hero:${mono}`}>
          <div>
            {w("greeting") && <p className="hello" data-in>{w("greeting")}</p>}
            <h1 data-split="now">{p.name}</h1>
            {titles.length > 0 && (
              <div data-in>
                <p className="sr">{titles.join(", ")}</p>
                <p className="roles" data-roles aria-hidden>{titles.map((t) => <span key={t}>{t}</span>)}</p>
              </div>
            )}
            {p.headline && <p className="hero-line" data-in>{p.headline}</p>}
            {p.status && <p className="hero-status" data-in>{p.status}</p>}
            <p className="btns" data-in>
              {live.some((s) => s.key === "projects") && w("heroPrimary") && <a className="btn solid" href="#projects">{w("heroPrimary")}</a>}
              {p.resume && w("resumeView") && <a className="btn" href="/resume" target="_blank"><Icon name="file" />{w("resumeView")}</a>}
            </p>
          </div>
        </section>
        {live.map((s) => <Fragment key={s.key}>{parts[s.key]}</Fragment>)}
      </Motion>
    </>
  );
}

function Title({ text }: { text: string }) {
  return text ? <h2 className="title" data-split>{text}</h2> : null;
}

function Panel({ project: p, site, number }: { project: Project; site: SiteText; number: number }) {
  const w = (name: string) => word(site, name);
  const href = `/projects/${p.slug}`;
  return (
    <li className="panel">
      <Link href={href} className="panel-pic" data-tilt tabIndex={-1} aria-hidden><Cover src={p.images[0]} seed={p.title} /></Link>
      <div className="panel-text">
        <p className="panel-top"><span className="panel-no" aria-hidden>{String(number).padStart(2, "0")}</span><span className="meta">{p.category || p.year}</span></p>
        <h3><Link href={href}>{p.title}</Link></h3>
        <p className="panel-sum">{p.summary}</p>
        {p.tech.length > 0 && <ul className="tech chips" aria-label={w("techLabel") || undefined}>{p.tech.slice(0, 8).map((t) => <li key={t}><TechLogo name={t} />{t}</li>)}</ul>}
        <div className="panel-links">
          {w("projectOpen") && <Link className="btn solid" href={href} aria-label={`${w("projectOpen")}: ${p.title}`}>{w("projectOpen")}<Icon name="arrow" /></Link>}
          {p.liveUrl && w("projectLive") && <a href={p.liveUrl} target="_blank" rel="noreferrer"><Icon name="open" />{w("projectLive")}</a>}
          {p.demoUrl && w("projectDemo") && <a href={p.demoUrl} target="_blank" rel="noreferrer"><Icon name="play" />{w("projectDemo")}</a>}
          {p.repoUrl && w("projectCode") && <a href={p.repoUrl} target="_blank" rel="noreferrer"><SocialIcon url={p.repoUrl} />{w("projectCode")}</a>}
        </div>
      </div>
    </li>
  );
}

/** Rows that shrink by two, widest first, whatever the number of skills. */
function pyramid(skills: Skill[]) {
  const n = skills.length;
  let r = Math.max(1, Math.round(Math.sqrt(n * 0.55)));
  while (n / r + r - 1 > 12 && r < n) r++;
  while (r > 1 && Math.floor(n / r + r - 1) - 2 * (r - 1) < 1) r--;
  const top = Math.floor(n / r + r - 1);
  const sizes = Array.from({ length: r }, (_, i) => top - 2 * i);
  let left = n - sizes.reduce((a, b) => a + b, 0);
  for (let i = 0; left > 0; i = (i + 1) % r, left--) sizes[i]++;
  let from = 0;
  return sizes.map((size) => skills.slice(from, (from += size)));
}
