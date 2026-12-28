import { requireAdmin } from "@/lib/auth";
import { countUnread, getProfile } from "@/lib/data";
import { collections, type CollectionKey } from "@/lib/collections";
import { iconUrl } from "@/lib/url";
import { AdminNav } from "@/components/admin-nav";
import { Connection } from "@/components/admin-draft";
import { logout } from "../actions";

const lists = (...keys: CollectionKey[]) => keys.map((k) => ({ href: `/admin/${k}`, label: collections[k].label }));

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const [unread, p] = await Promise.all([countUnread(), getProfile()]);
  return (
    <div className="shell">
      <AdminNav unread={unread} icon={iconUrl(192, p)} signOut={logout} groups={[
        { title: "Only you see this", items: [{ href: "/admin", label: "Overview" }, { href: "/admin/schedule", label: "Schedule" }, { href: "/admin/hackathons", label: "Hackathons" }, { href: "/admin/applications", label: "Applications" }, { href: "/admin/messages", label: "Messages", count: unread }, { href: "/admin/visitors", label: "Visitors" }] },
        { title: "Your work", items: lists("projects", "posts", "pages") },
        { title: "About you", items: [{ href: "/admin/profile", label: "Profile & resume" }, ...lists("skills", "experience", "education", "achievements", "certifications", "stats")] },
        { title: "Site", items: [{ href: "/admin/sections", label: "Show / hide sections" }, { href: "/admin/site", label: "Site text & look" }, { href: "/admin/account", label: "Password & backup" }] },
      ]} />
      <Connection />
      <main>{children}</main>
    </div>
  );
}
