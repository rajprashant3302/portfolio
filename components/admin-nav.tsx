"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

type Item = { href: string; label: string; count?: number };
export type NavGroup = { title: string; items: Item[] };

const draw = {
  Home: "M4 11 12 4l8 7v8.5a.5.5 0 0 1-.5.5H15v-6H9v6H4.5a.5.5 0 0 1-.5-.5Z",
  Projects: "M3.5 7h6l2 2.5h9V19h-17ZM3.5 7V5h5",
  Schedule: "M4 6.5h16V20H4ZM4 10.5h16M8 4v4M16 4v4",
  Messages: "M4 5.5h16v13H4ZM4 7l8 6 8-6",
  Blog: "M5 19.5 6 15 16.5 4.5l3.5 3.5L9.5 18.5ZM14 7l3.5 3.5",
  Visitors: "M4 20V11M10 20V5M16 20v-7M21 20H3",
  Add: "M12 5v14M5 12h14",
  Open: "M14 4h6v6M20 4l-9 9M18 13.5V20H4V6h6.5",
  Hackathons: "M7 4h10v5a5 5 0 0 1-10 0ZM7 5.5H4c0 3 1 4.5 3.3 5M17 5.5h3c0 3-1 4.5-3.3 5M12 14v3.5M8 20h8",
  Applications: "M4 8h16v11H4ZM9 8V5h6v3M4 13h16",
  Pages: "M6 3h8l4 4v14H6ZM14 3v4h4",
  Profile: "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8M4.5 20c.6-4 3.5-5.5 7.5-5.5s6.9 1.5 7.5 5.5",
  Skills: "M12 3.5 20.5 8 12 12.5 3.5 8ZM3.5 12l8.5 4.5 8.5-4.5M3.5 16l8.5 4.5 8.5-4.5",
  Experience: "M6 4v16M6 6h9M6 12h12M6 18h7",
  Education: "M12 5 2.5 9.5 12 14l9.5-4.5ZM6.5 11.5V16c2 2.5 9 2.5 11 0v-4.5",
  Achievements: "m12 4 2.4 5 5.6.7-4.1 3.8 1.1 5.5-5-2.8-5 2.8 1.1-5.5L4 9.7 9.6 9Z",
  Certifications: "M12 3.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11M8.5 13.5 7 21l5-2.5L17 21l-1.5-7.5",
  Numbers: "M9.5 4 7.5 20M16.5 4l-2 16M4.5 9h16M3.5 15h16",
  Sections: "M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12ZM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5",
  Site: "M4 7h9M17 7h3M15 5v4M4 17h3M11 17h9M9 15v4",
  Password: "M6 11h12v9H6ZM8.5 11V8a3.5 3.5 0 0 1 7 0v3",
  SignOut: "M10 4H5v16h5M14 8l4 4-4 4M18 12H9",
  Menu: "M4 6.5h16M4 12h16M4 17.5h16",
  Close: "m6 6 12 12M18 6 6 18",
};
const icons: Record<string, keyof typeof draw> = {
  "/admin": "Home", "/admin/schedule": "Schedule", "/admin/hackathons": "Hackathons", "/admin/applications": "Applications", "/admin/messages": "Messages", "/admin/visitors": "Visitors",
  "/admin/projects": "Projects", "/admin/posts": "Blog", "/admin/pages": "Pages", "/admin/profile": "Profile", "/admin/skills": "Skills", "/admin/experience": "Experience", "/admin/education": "Education",
  "/admin/achievements": "Achievements", "/admin/certifications": "Certifications", "/admin/stats": "Numbers", "/admin/sections": "Sections", "/admin/site": "Site", "/admin/account": "Password",
};
const Glyph = ({ name }: { name: keyof typeof draw }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={draw[name]} /></svg>;

/** Tabs and a full menu on phones, a side list on wide screens. */
export function AdminNav({ groups, unread, signOut, icon }: { groups: NavGroup[]; unread: number; icon: string; signOut: () => Promise<void> }) {
  const path = usePathname(), sheet = useRef<HTMLDialogElement>(null), adds = useRef<HTMLDivElement>(null);
  const here = (href: string) => ((href === "/admin" ? path === href : path === href || path.startsWith(`${href}/`)) ? "page" as const : undefined);
  const open = () => sheet.current?.showModal(), close = () => sheet.current?.close();
  const side = useRef<HTMLElement>(null), from = useRef(0);
  // Keep the page you're on in view in a long menu.
  useEffect(() => {
    const box = side.current, at = box?.querySelector<HTMLElement>("[aria-current]");
    if (!box || !at || !box.clientHeight) return;
    const a = at.getBoundingClientRect(), b = box.getBoundingClientRect();
    if (a.top < b.top + 40 || a.bottom > b.bottom - 40) box.scrollTop += a.top - b.top - b.height / 2;
  }, [path]);
  const menu = (
    <nav className="menu" aria-label="Admin">
      {groups.map((g) => (
        <div key={g.title}>
          <h2>{g.title}</h2>
          {g.items.map((i) => <Link key={i.href} href={i.href} aria-current={here(i.href)} onClick={close}><Glyph name={icons[i.href] ?? "Pages"} />{i.label}{i.count ? <span className="count" aria-label={`${i.count} unread`}>{i.count}</span> : null}</Link>)}
        </div>
      ))}
      <div><Link href="/" target="_blank"><Glyph name="Open" />View site</Link><form action={signOut}><button><Glyph name="SignOut" />Sign out</button></form></div>
    </nav>
  );
  const tabs = [["Home", "/admin"], ["Schedule", "/admin/schedule"], ["Projects", "/admin/projects"], ["Blog", "/admin/posts"], ["Messages", "/admin/messages"]] as const;
  const quick = [["Schedule entry", "schedule"], ["Application", "applications"], ["Hackathon", "hackathons"], ["Project", "projects"], ["Blog post", "posts"]] as const;
  const dot = unread > 0 && <span className="count" aria-label={`${unread} unread`}>{unread}</span>;
  // eslint-disable-next-line @next/next/no-img-element
  const brand = <Link href="/admin" className="brand" onClick={close}><img src={icon} alt="" width={34} height={34} />Admin panel</Link>;
  return (
    <>
      <header className="topbar">
        {brand}
        <button type="button" className="act add" popoverTarget="quick-add" aria-label="Add something" title="Add"><Glyph name="Add" /></button>
        <Link href="/admin/schedule" className="act only-wide" aria-label="Schedule" title="Schedule" aria-current={here("/admin/schedule")}><Glyph name="Schedule" /></Link>
        <Link href="/admin/messages" className="act only-wide" aria-label={`Messages, ${unread} unread`} title="Messages" aria-current={here("/admin/messages")}><Glyph name="Messages" />{dot}</Link>
        <Link href="/admin/visitors" className="act only-wide" aria-label="Visitors" title="Visitors" aria-current={here("/admin/visitors")}><Glyph name="Visitors" /></Link>
        <Link href="/" target="_blank" className="act" aria-label="View site" title="View site"><Glyph name="Open" /></Link>
        <button type="button" className="act burger" onClick={open} aria-label="Open menu"><Glyph name="Menu" /></button>
      </header>
      <div ref={adds} id="quick-add" popover="auto" className="quick-add">
        <p>Add a new</p>
        {quick.map(([name, key]) => <Link key={key} href={`/admin/${key}/new`} onClick={() => adds.current?.hidePopover()}>{name}</Link>)}
      </div>
      <aside ref={side} className="side">{menu}</aside>
      <nav className="tabs" aria-label="Main tabs">
        {tabs.map(([name, href]) => <Link key={href} href={href} aria-current={here(href)}><Glyph name={name} />{name}{name === "Messages" && dot}</Link>)}
      </nav>
      <dialog ref={sheet} className="sheet" aria-label="Menu"
        onClick={(e) => { if (e.target === e.currentTarget && e.clientX < e.currentTarget.getBoundingClientRect().left) close(); }} // tap beside it
        onTouchStart={(e) => { from.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => { if (e.changedTouches[0].clientX - from.current > 90) close(); }}>
        <div className="sheet-top">{brand}<button type="button" className="act" onClick={close} aria-label="Close menu"><Glyph name="Close" /></button></div>
        {menu}
      </dialog>
    </>
  );
}
