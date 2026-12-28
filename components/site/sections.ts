import type { getHome } from "@/lib/data";
import type { SectionSetting } from "@/lib/collections";

type Home = Awaited<ReturnType<typeof getHome>>;

/** Sections that are switched on and have something to show, in the chosen order. */
export function liveSections(h: Home): SectionSetting[] {
  const has = {
    about: Boolean(h.profile.bio || h.profile.photo || h.profile.resume),
    stats: h.stats.length > 0, projects: h.projects.length > 0, skills: h.skills.length > 0,
    experience: h.experience.length > 0, achievements: h.achievements.length > 0, certifications: h.certifications.length > 0, education: h.education.length > 0,
    contact: true,
  };
  return h.site.sections.filter((s) => s.show && has[s.key]);
}
