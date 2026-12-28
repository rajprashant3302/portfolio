import { siCodechef, siCodeforces, siDevdotto, siDiscord, siFacebook, siGithub, siGitlab, siHackerrank, siHashnode, siInstagram, siKaggle, siLeetcode, siMedium, siStackoverflow, siTelegram, siThreads, siWhatsapp, siX, siYoutube } from "simple-icons";
import logos from "@/lib/logos.json";
import { imageUrl } from "./cover";

const linkedin = "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 1 1 0-4.125 2.062 2.062 0 0 1 0 4.125zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0z";
const hosts: [RegExp, string][] = [
  [/(^|\.)linkedin\.com$/, linkedin], [/(^|\.)github\.(com|io)$/, siGithub.path], [/(^|\.)gitlab\.com$/, siGitlab.path],
  [/(^|\.)leetcode\.(com|cn)$/, siLeetcode.path], [/(^|\.)codeforces\.com$/, siCodeforces.path], [/(^|\.)codechef\.com$/, siCodechef.path],
  [/(^|\.)(x|twitter)\.com$/, siX.path], [/(^|\.)instagram\.com$/, siInstagram.path], [/(^|\.)facebook\.com$/, siFacebook.path],
  [/(^|\.)(youtube\.com|youtu\.be)$/, siYoutube.path], [/(^|\.)kaggle\.com$/, siKaggle.path], [/(^|\.)hackerrank\.com$/, siHackerrank.path],
  [/(^|\.)medium\.com$/, siMedium.path], [/(^|\.)dev\.to$/, siDevdotto.path], [/(^|\.)hashnode\.(com|dev)$/, siHashnode.path],
  [/(^|\.)stackoverflow\.com$/, siStackoverflow.path], [/(^|\.)(discord\.com|discord\.gg)$/, siDiscord.path], [/(^|\.)(t\.me|telegram\.me)$/, siTelegram.path],
  [/(^|\.)(wa\.me|whatsapp\.com)$/, siWhatsapp.path], [/(^|\.)threads\.(net|com)$/, siThreads.path],
];

const lines = {
  mail: "M3 6.5h18v12H3zM3.5 7l8.5 7 8.5-7",
  file: "M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6",
  download: "M12 4v11M7.5 11 12 15.5 16.5 11M5 20h14",
  open: "M14 4h6v6M20 4l-9 9M18 13.5V20H4V6h6.5",
  play: "M8 5v14l11-7z",
  code: "M8.5 7 3.5 12l5 5M15.5 7l5 5-5 5",
  arrow: "M4 12h15M13 6l6 6-6 6",
  link: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
  database: "M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3",
  network: "M12 5.5 6 12l6 6.5L18 12zM12 5.5v13M6 12h12M12 3.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4M12 16.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4M5 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4M19 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4",
  chart: "M4 3v17h17M7 16l11-10M8 9h.01M12 14.5h.01M14 6h.01M17 11h.01",
  vector: "M5 19V4M5 19h15M5 19 17 7M12 7h5v5",
  search: "M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13M15.5 15.5 21 21M8 10.5h5",
  tool: "M12 3 20.5 7.5v9L12 21l-8.5-4.5v-9zM3.5 7.5 12 12l8.5-4.5M12 12v9",
};

export function Icon({ name }: { name: keyof typeof lines }) {
  return <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={lines[name]} /></svg>;
}

/** The right brand mark for a link, worked out from its address. */
export function SocialIcon({ url }: { url: string }) {
  if (url.startsWith("mailto:")) return <Icon name="mail" />;
  const host = URL.canParse(url) ? new URL(url).hostname : "";
  const path = hosts.find(([re]) => re.test(host))?.[1];
  return path ? <svg className="icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d={path} /></svg> : <Icon name="link" />;
}

const ideas: [RegExp, keyof typeof lines][] = [
  [/sql|database/i, "database"], [/embedding|vector/i, "vector"], [/search|retriev|rag/i, "search"],
  [/regress|statist|analy|data/i, "chart"], [/learning|neural|\bai\b|llm|nlp|vision/i, "network"],
];

/** Logo for a technology: an uploaded one, a known one, or a drawn symbol. */
export function TechLogo({ name, custom }: { name: string; custom?: string }) {
  const key = name.toLowerCase().replace(/\+/g, "plus").replace(/#/g, "sharp").replace(/[^a-z0-9]/g, "");
  const hit = Object.hasOwn(logos, key) ? (logos as unknown as Record<string, [string, number?]>)[key] : null;
  // eslint-disable-next-line @next/next/no-img-element
  if (custom || hit) return <img className={`logo${custom || !hit?.[1] ? "" : hit[1] === 2 ? " backed" : " flip"}`} src={custom ? imageUrl(custom) : `/logos/${hit![0]}`} alt="" loading="lazy" />;
  return <span className="logo drawn-logo"><Icon name={ideas.find(([re]) => re.test(name))?.[1] ?? "tool"} /></span>;
}
