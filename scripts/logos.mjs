// npm run logos: copies technology logos into public/logos and writes lib/logos.json.
// Only needed after updating the devicon or simple-icons package.
import fs from "node:fs";
import * as simple from "simple-icons";

const root = "node_modules/devicon", out = "public/logos";
fs.mkdirSync(out, { recursive: true });
const norm = (s) => s.toLowerCase().replace(/\+/g, "plus").replace(/#/g, "sharp").replace(/[^a-z0-9]/g, "");
const light = (h) => { const x = h.length === 4 ? [...h.slice(1)].map((c) => c + c).join("") : h.slice(1, 7); const [r, g, b] = [0, 2, 4].map((i) => parseInt(x.slice(i, i + 2), 16)); return (0.3 * r + 0.59 * g + 0.11 * b) / 255; };
/** Logos drawn only in near-black need flipping on a dark page. */
const isDark = (svg) => {
  const c = (svg.match(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/gi) ?? []);
  const dark = c.filter((h) => light(h) < 0.2).length;
  return !/gradient/i.test(svg) && (c.length === 0 || dark === c.length || (dark > 0 && c.every((h) => light(h) < 0.2 || light(h) > 0.95)));
};
// Colourful logos with near-black lettering: these get a light backing on a dark page.
const backed = new Set(["amazonwebservices", "elasticsearch", "mysql", "pandas", "scikitlearn"]);
const map = {};
const add = (names, file, dark) => { for (const n of names) map[norm(n)] ??= dark ? [file, Number(dark)] : [file]; };

for (const d of JSON.parse(fs.readFileSync(`${root}/devicon.json`, "utf8"))) {
  const v = ["original", "plain", "original-wordmark", "plain-wordmark"].find((x) => {
    const f = `${root}/icons/${d.name}/${d.name}-${x}.svg`;
    return d.versions.svg.includes(x) && fs.existsSync(f) && fs.statSync(f).size < (d.name === "linux" ? 200_000 : 60_000);
  });
  if (!v) continue;
  const svg = fs.readFileSync(`${root}/icons/${d.name}/${d.name}-${v}.svg`, "utf8");
  if (/<script|<foreignObject|\son\w+=/i.test(svg)) continue;
  fs.writeFileSync(`${out}/${d.name}.svg`, svg);
  add([d.name, ...(d.altnames ?? [])], `${d.name}.svg`, backed.has(d.name) ? 2 : isDark(svg));
}
// Brands devicon lacks, as single-colour marks.
for (const i of Object.values(simple)) {
  if (!i?.path || map[norm(i.title)]) continue;
  if (!["Neon", "JSON Web Tokens", "LangChain", "Hugging Face", "OpenCV", "Ollama", "Cloudinary", "Prisma", "Drizzle", "Clerk", "Stripe", "Render", "Expo", "shadcn/ui", "GSAP", "Zod", "tRPC", "Turborepo", "pnpm", "Bun", "Resend", "Razorpay"].includes(i.title)) continue;
  const file = `${i.slug}.svg`, dark = light(`#${i.hex}`) < 0.2;
  fs.writeFileSync(`${out}/${file}`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#${i.hex}" d="${i.path}"/></svg>`);
  add([i.title, i.slug], file, dark);
}
const alias = { c: "c", "C/C++": "cplusplus", "C++": "cplusplus", "JavaScript (ES6+)": "javascript", js: "javascript", ts: "typescript", "React.js": "react", "Next.js": "nextjs", "Node.js": "nodejs", "Express.js": "express", Tailwind: "tailwindcss", Postgres: "postgresql", NeonDB: "neon", Mongo: "mongodb", Kafka: "apachekafka", "Apache Kafka": "apachekafka", "Git/GitHub": "git", "Scikit-Learn": "scikitlearn", sklearn: "scikitlearn", JWT: "jsonwebtokens", AWS: "amazonwebservices", "Socket.IO": "socketio", HTML: "html5", CSS: "css3", "VS Code": "vscode", "React Native": "reactnative", "Vue.js": "vuejs", Go: "go", Golang: "go", Kubernetes: "kubernetes", K8s: "kubernetes", GCP: "googlecloud", "Redux Toolkit": "redux", "Material UI": "materialui", MUI: "materialui" };
for (const [k, to] of Object.entries(alias)) if (map[to]) map[norm(k)] = map[to]; else console.log("no logo for", k);
fs.writeFileSync("lib/logos.json", JSON.stringify(map));
console.log(Object.keys(map).length, "names");
