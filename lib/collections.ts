// The single description of every editable list. Admin forms, validation and
// database models are all generated from it: add a field here and it appears
// everywhere in /admin.
export type FieldType =
  | "text" | "textarea" | "url" | "email" | "tags" | "image" | "pdf" | "checkbox" | "links" | "color" | "sections" | "gallery" | "date" | "time" | "select" | "timeline" | "repeat";

export type Field = {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  max?: number;
  help?: string;
  placeholder?: string;
  /** Used until the field has been saved once. */
  default?: string;
  /** Starts a titled group in the admin form. */
  group?: string;
  /** Shows formatting buttons above the text. */
  markdown?: boolean;
  /** The file opens only for the signed-in owner. */
  private?: boolean;
  /** Choices of a select (the first is the default), or ready-made steps of a timeline. */
  options?: string[];
};

export type CollectionConfig = {
  /** Wording for the on/off switch. */
  states?: { on: string; off: string; label: string };
  label: string;
  singular: string;
  titleField: string;
  subField?: string;
  fields: Field[];
};

export const collections = {
  projects: {
    label: "Projects",
    singular: "project",
    titleField: "title",
    subField: "summary",
    states: { on: "Active", off: "Inactive", label: "Active (inactive projects are hidden from the site)" },
    fields: [
      { name: "title", label: "Title", type: "text", required: true, max: 80 },
      { name: "summary", label: "Short summary", type: "textarea", required: true, max: 260, help: "One or two sentences. Shown on the project card." },
      { name: "body", label: "Full write-up", type: "textarea", max: 12000, help: "Shown on the project page. Leave a blank line between paragraphs." },
      { name: "category", label: "Type of project", type: "text", max: 40, placeholder: "Microservices" },
      { name: "year", label: "Year", type: "text", max: 40 },
      { name: "role", label: "Your role", type: "text", max: 80 },
      { name: "tech", label: "Built with", type: "tags", help: "Separate with commas." },
      { name: "images", label: "Images", type: "gallery", help: "Upload pictures or paste image links, up to 12. The top image is the one on the project card; wide 16:9 pictures fit best. Without any, a 3D cover is drawn for you." },
      { name: "liveUrl", label: "Deployed link", type: "url", help: "Where the project is running." },
      { name: "demoUrl", label: "Demo link", type: "url", help: "A video or a demo, for example on YouTube." },
      { name: "repoUrl", label: "Source code link", type: "url" },
      { name: "links", label: "More links", type: "links", help: "Anything else: slides, docs, an article, the app store." },
      { name: "slug", label: "Page address", type: "text", max: 80, help: "Leave blank to make it from the title." },
      { name: "featured", label: "Feature on the home page", type: "checkbox", help: "If nothing is featured, the home page shows every project." },
    ],
  },
  posts: {
    label: "Blog",
    singular: "post",
    titleField: "title",
    subField: "summary",
    states: { on: "Published", off: "Draft", label: "Published (drafts are not on the site)" },
    fields: [
      { name: "title", label: "Title", type: "text", required: true, max: 120 },
      { name: "summary", label: "Short summary", type: "textarea", required: true, max: 300, help: "One or two sentences. Shown on the blog page and at the top of the post." },
      { name: "images", label: "Pictures", type: "gallery", help: "The first one is the top image. Any others are shown under the post." },
      { name: "body", label: "Post", type: "textarea", markdown: true, required: true, max: 60000, help: "Leave a blank line between paragraphs. ## Heading, **bold**, *italic*, - list item, > quote, [text](https://link), ![description](https://picture-link), `code`, and ``` on the lines before and after a block of code." },
      { name: "tags", label: "Topics", type: "tags", help: "Separate with commas." },
      { name: "date", label: "Date", type: "date", help: "Blank uses today." },
      { name: "slug", label: "Page address", type: "text", max: 80, help: "Leave blank to make it from the title. The post lives at /blog/your-address." },
    ],
  },
  achievements: {
    label: "Achievements",
    singular: "achievement",
    titleField: "title",
    subField: "issuer",
    fields: [
      { name: "title", label: "Title", type: "text", required: true, max: 120 },
      { name: "issuer", label: "Given by", type: "text", max: 120 },
      { name: "year", label: "Year", type: "text", max: 20 },
      { name: "description", label: "Description", type: "textarea", max: 600 },
      { name: "url", label: "Proof link", type: "url", help: "Certificate, results page or post." },
    ],
  },
  certifications: {
    label: "Certifications",
    singular: "certificate",
    titleField: "title",
    subField: "issuer",
    fields: [
      { name: "title", label: "Certificate", type: "text", required: true, max: 120 },
      { name: "issuer", label: "Given by", type: "text", max: 120, placeholder: "Coursera, AWS, NPTEL" },
      { name: "date", label: "Date", type: "text", max: 40, placeholder: "Mar 2026" },
      { name: "image", label: "Picture of the certificate", type: "image", help: "JPG, PNG, WebP, AVIF or GIF, up to 4 MB." },
      { name: "file", label: "Certificate PDF", type: "pdf", help: "Up to 4 MB. Opens when someone clicks the certificate." },
      { name: "url", label: "Verification link", type: "url", help: "The issuer's page that proves it. Used instead of the PDF when both are set." },
      { name: "credentialId", label: "Credential ID", type: "text", max: 80 },
    ],
  },
  skills: {
    label: "Skills",
    singular: "skill",
    titleField: "name",
    subField: "group",
    fields: [
      { name: "name", label: "Skill", type: "text", required: true, max: 32 },
      { name: "group", label: "Group", type: "text", max: 40, placeholder: "Languages", help: "Skills with the same group are shown together." },
      { name: "logo", label: "Logo", type: "image", help: "Only needed if the right logo doesn't appear by itself. Most languages, frameworks and tools are recognised by name." },
    ],
  },
  stats: {
    label: "Numbers",
    singular: "number",
    titleField: "value",
    subField: "label",
    fields: [
      { name: "value", label: "Number", type: "text", required: true, max: 7, help: "Built out of 3D blocks as visitors scroll. Up to 7 characters, 4 look best." },
      { name: "label", label: "What it means", type: "text", required: true, max: 90 },
    ],
  },
  experience: {
    label: "Experience",
    singular: "role",
    titleField: "role",
    subField: "company",
    fields: [
      { name: "role", label: "Role", type: "text", required: true, max: 100 },
      { name: "company", label: "Company or team", type: "text", required: true, max: 100 },
      { name: "period", label: "Dates", type: "text", max: 60, placeholder: "Jun 2025 – now" },
      { name: "location", label: "Location", type: "text", max: 80 },
      { name: "url", label: "Link", type: "url" },
      { name: "description", label: "What you did", type: "textarea", max: 2000, help: "Each new line becomes its own point." },
    ],
  },
  education: {
    label: "Education",
    singular: "entry",
    titleField: "degree",
    subField: "school",
    fields: [
      { name: "degree", label: "Degree or course", type: "text", required: true, max: 120 },
      { name: "school", label: "School", type: "text", required: true, max: 120 },
      { name: "period", label: "Dates", type: "text", max: 60 },
      { name: "score", label: "Grade", type: "text", max: 40, placeholder: "9.13 CGPA" },
      { name: "description", label: "Details", type: "textarea", max: 1000 },
    ],
  },
  pages: {
    label: "Extra pages",
    singular: "page",
    titleField: "title",
    subField: "slug",
    fields: [
      { name: "title", label: "Title", type: "text", required: true, max: 80 },
      { name: "intro", label: "Opening line", type: "textarea", max: 300 },
      { name: "cover", label: "Picture", type: "image" },
      { name: "body", label: "Text", type: "textarea", max: 20000, help: "Leave a blank line between paragraphs. Start a line with ## to make it a heading." },
      { name: "slug", label: "Page address", type: "text", max: 80, help: "Leave blank to make it from the title. The page lives at /p/your-address." },
      { name: "inMenu", label: "Show in the menu", type: "checkbox" },
    ],
  },
} satisfies Record<string, CollectionConfig>;

export type CollectionKey = keyof typeof collections;
export const collectionKeys = Object.keys(collections) as CollectionKey[];
export const isCollection = (k: unknown): k is CollectionKey =>
  typeof k === "string" && Object.hasOwn(collections, k);
export const getConfig = (k: CollectionKey): CollectionConfig => collections[k];

export const profileFields: Field[] = [
  { name: "name", label: "Name", type: "text", required: true, max: 60 },
  { name: "role", label: "What you do", type: "text", max: 80, placeholder: "Full-stack developer" },
  { name: "roles", label: "Rotating titles", type: "tags", help: "Separate with commas. These flip one after another under your name." },
  { name: "headline", label: "Opening line", type: "textarea", max: 220, help: "Sits under your name at the top of the site." },
  { name: "bio", label: "About you", type: "textarea", max: 3000, help: "The first paragraph is set large. Leave a blank line between paragraphs." },
  { name: "location", label: "Location", type: "text", max: 80 },
  { name: "status", label: "Availability", type: "text", max: 80, placeholder: "Open to internships" },
  { name: "email", label: "Public email", type: "email" },
  { name: "links", label: "Social links", type: "links" },
  { name: "photo", label: "Photo", type: "image", help: "Shown in About me, framed by 3D blocks. A portrait with some space around your head looks best." },
  { name: "resume", label: "Resume", type: "pdf", help: "PDF, up to 4 MB. Uploading a new one replaces the old one." },
  { name: "icon", label: "Browser tab icon", type: "image", help: "The small picture on the browser tab. Blank uses the face from your photo." },
  { name: "seoTitle", label: "Search title", type: "text", max: 70, help: "Shown in browser tabs and search results. Blank uses your name." },
  { name: "seoDescription", label: "Search description", type: "textarea", max: 180 },
  { name: "googleCode", label: "Google Search Console code", type: "text", max: 200, help: "Only needed once, to show Google the site is yours. Choose the HTML tag method there and paste the tag here." },
];

export const sectionKeys = ["about", "stats", "projects", "skills", "experience", "achievements", "certifications", "education", "contact"] as const;
export type SectionKey = (typeof sectionKeys)[number];
export type SectionSetting = { key: SectionKey; menu: string; show: boolean };
export const defaultSections: SectionSetting[] = [
  { key: "about", menu: "About", show: true },
  { key: "stats", menu: "", show: true },
  { key: "projects", menu: "Projects", show: true },
  { key: "skills", menu: "Skills", show: true },
  { key: "experience", menu: "Experience", show: true },
  { key: "achievements", menu: "Achievements", show: true },
  { key: "certifications", menu: "Certificates", show: true },
  { key: "education", menu: "", show: true },
  { key: "contact", menu: "Contact", show: true },
];

const t = (name: string, label: string, def: string, extra: Partial<Field> = {}): Field =>
  ({ name, label, type: "text", max: 80, default: def, ...extra });

/** Every piece of wording and the look of the public site. */
export const siteFields = [
  t("mainColor", "Block colour", "#6f4bff", { type: "color", group: "Look", help: "Colours the 3D blocks and tints the page. Two neighbouring colours are mixed from it, so each section gets its own." }),
  t("sparkColor", "Accent blocks", "#ff7a33", { type: "color" }),
  t("monogram", "3D letters at the top", "", { max: 7, help: "Blank shows the developer at a desk. Type your initials to build those instead." }),
  t("greeting", "Greeting above your name", "Hello, I'm", { max: 40 }),
  t("closingWord", "3D word beside the contact form", "HELLO", { max: 7 }),
  { name: "sections", label: "Sections", type: "sections", help: "Untick a section to hide it from your site. Nothing is deleted, so you can show it again any time. Use the arrows to change the order. A blank menu name leaves it out of the menu." },
  t("aboutTitle", "About heading", "About me", { group: "Headings" }),
  t("statsTitle", "Numbers heading", "In numbers"),
  t("projectsTitle", "Projects heading", "My work"),
  t("moreTitle", "Last project panel: heading", "Want to see more?"),
  t("moreText", "Last project panel: text", "Every project has its own page with the full story.", { max: 160 }),
  t("skillsTitle", "Skills heading", "Tech stack"),
  t("experienceTitle", "Experience heading", "Experience"),
  t("achievementsTitle", "Achievements heading", "Achievements"),
  t("certificationsTitle", "Certifications heading", "Certifications"),
  t("educationTitle", "Education heading", "Education"),
  t("contactTitle", "Contact heading", "Get in touch"),
  t("contactIntro", "Contact text", "Have a project, a role or a question? Send me a message.", { type: "textarea", max: 400 }),
  t("heroPrimary", "Top button: projects", "See my projects", { group: "Buttons and links", max: 40, help: "Clear any button's text to remove the button." }),
  t("resumeView", "Resume button", "View resume", { max: 40 }),
  t("resumeDownload", "Resume download button", "Download PDF", { max: 40 }),
  t("projectOpen", "Project details button", "Read more", { max: 40 }),
  t("projectLive", "Project live button", "Open live", { max: 40 }),
  t("projectDemo", "Project demo button", "Watch demo", { max: 40 }),
  t("projectCode", "Project code button", "Source code", { max: 40 }),
  t("projectsAll", "All projects button", "See all projects", { max: 40 }),
  t("achievementLink", "Achievement link", "View proof", { max: 40 }),
  t("certificateLink", "Certificate link", "View certificate", { max: 40 }),
  t("blogMenu", "Blog name in the menu", "Blog", { group: "Blog", max: 24, help: "Clear it to take the blog out of the menu." }),
  t("blogTitle", "Blog heading", "Blog"),
  t("blogIntro", "Blog opening line", "", { type: "textarea", max: 300 }),
  t("blogOpen", "Post details link", "Read post", { max: 40 }),
  t("blogRead", "Reading time", "{minutes} min read", { max: 40, help: "{minutes} is worked out from the length of the post." }),
  t("blogNext", "Post page: next", "Next post", { max: 40 }),
  t("blogEmpty", "Shown while there are no posts", "No posts yet. Check back soon.", { max: 160 }),
  t("yearLabel", "Project page: year", "Year", { group: "Project page", max: 40 }),
  t("roleLabel", "Project page: role", "Role", { max: 40 }),
  t("techLabel", "Project page: tools", "Built with", { max: 40 }),
  t("nextLabel", "Project page: next", "Next project", { max: 40 }),
  t("formName", "Name label", "Your name", { group: "Contact form", max: 40 }),
  t("formEmail", "Email label", "Your email", { max: 40 }),
  t("formMessage", "Message label", "Message", { max: 40 }),
  t("formButton", "Send button", "Send message", { max: 40 }),
  t("formDone", "After sending", "Sent. I'll reply by email.", { max: 120 }),
  t("footer", "Footer text", "", { group: "Footer", max: 160, help: "Blank shows your name." }),
  t("copyright", "Copyright line", "© {year} {name}. All rights reserved.", { max: 160, help: "{year} becomes the current year and {name} your name. Clear it to remove the line." }),
] satisfies Field[];
export type SiteText = { sections: SectionSetting[]; [name: string]: string | SectionSetting[] };
/** Reads one piece of wording. */
export const word = (site: SiteText, name: string) => { const v = site[name]; return typeof v === "string" ? v : ""; };

type Base = { id: string; published: boolean };
export type Project = Base & {
  title: string; slug: string; summary: string; body: string; category: string; year: string; role: string;
  tech: string[]; liveUrl: string; demoUrl: string; repoUrl: string; images: string[]; links: SocialLink[]; featured: boolean;
};
export type Post = Base & { title: string; summary: string; images: string[]; body: string; tags: string[]; date: string; slug: string };
export type Achievement = Base & { title: string; issuer: string; year: string; description: string; url: string };
export type Certification = Base & { title: string; issuer: string; date: string; image: string; file: string; url: string; credentialId: string };
export type Skill = Base & { name: string; group: string; logo: string };
export type Stat = Base & { value: string; label: string };
export type CustomPage = Base & { title: string; intro: string; cover: string; body: string; slug: string; inMenu: boolean };
export type Experience = Base & { role: string; company: string; period: string; location: string; url: string; description: string };
export type Education = Base & { degree: string; school: string; period: string; score: string; description: string };
export type SocialLink = { label: string; url: string };
export type Profile = {
  name: string; role: string; roles: string[]; headline: string; bio: string; location: string; status: string;
  email: string; links: SocialLink[]; photo: string; icon: string; resume: string; seoTitle: string; seoDescription: string; googleCode: string;
};
export type Item = Record<string, unknown> & Base;
