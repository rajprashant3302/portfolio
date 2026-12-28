import type { Achievement, Education, Experience, Profile, Project, Skill, Stat } from "./collections";

// Placeholder content. Shown until MONGODB_URI is set, and loaded by `npm run seed`.
const p = <T extends object>(rows: T[]) => rows.map((r, i) => ({ id: `sample-${i}`, published: true, ...r }));

export const sampleProfile: Profile = {
  name: "Your Name",
  role: "Full-stack developer", roles: [],
  headline: "Placeholder line. Say what you build and who it is for.",
  bio: "This is placeholder text. Write two or three sentences about what you make and why you like making it.\n\nThen add the details: where you study or work, what you are learning, and what you want to do next. Edit it all from the admin.",
  location: "Your city",
  status: "Open to work",
  email: "you@example.com",
  links: [{ label: "GitHub", url: "https://github.com" }, { label: "LinkedIn", url: "https://www.linkedin.com" }],
  photo: "", icon: "", googleCode: "", resume: "", seoTitle: "", seoDescription: "",
};

const project = (title: string, slug: string, year: string, tech: string[], summary: string) => ({
  title, slug, year, tech, summary, category: "Sample", role: "Your role", featured: false, images: [], links: [], liveUrl: "", demoUrl: "", repoUrl: "",
  body: "Placeholder write-up. What was the problem?\n\nWhat did you build, and which decision are you proud of?\n\nWhat happened after it shipped?",
});
export const sampleProjects: Project[] = p([
  project("Sample One", "sample-one", "2026", ["Next.js", "MongoDB", "Tailwind"], "Placeholder project. Describe what it does in a sentence or two."),
  project("Second Sample", "second-sample", "2025", ["React Native", "Node.js"], "Placeholder project. Mention the hard part and how you got past it."),
  project("Third Thing", "third-thing", "2024", ["Python", "PyTorch", "FastAPI", "Docker"], "Placeholder project. Add a cover image, or keep the drawn one."),
]);
export const sampleAchievements: Achievement[] = p([
  { title: "Placeholder hackathon win", issuer: "Event name", year: "2026", description: "What you built and how many teams took part.", url: "" },
  { title: "Placeholder certificate", issuer: "Organisation", year: "2025", description: "What it covers.", url: "" },
  { title: "Placeholder contest rank", issuer: "Platform", year: "2024", description: "Your rank or rating.", url: "" },
]);
export const sampleSkills: Skill[] = p(
  ["JavaScript", "TypeScript", "React", "Next.js", "Node.js", "MongoDB", "Express", "Python", "Docker", "Git", "Linux", "Tailwind"].map((name, i) => ({ name, group: i < 2 ? "Languages" : "Tools", logo: "" })),
);
export const sampleStats: Stat[] = p([{ value: "100", label: "Placeholder number" }, { value: "2026", label: "Another placeholder" }]);
export const sampleExperience: Experience[] = p([
  { role: "Developer", company: "Sample company", period: "2025 – now", location: "Remote", url: "", description: "Placeholder. What you own and what changed because of your work." },
  { role: "Intern", company: "Another company", period: "Summer 2024", location: "Your city", url: "", description: "Placeholder. What you shipped." },
]);
export const sampleEducation: Education[] = p([
  { degree: "Your degree", school: "Your college", period: "2023 – 2027", score: "", description: "Placeholder. Coursework, clubs or grades worth mentioning." },
]);
