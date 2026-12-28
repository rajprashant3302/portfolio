export const paragraphs = (s: string) => s.split(/\n\s*\n/).map((t) => t.trim()).filter(Boolean);
export const lines = (s: string) => s.split("\n").map((t) => t.replace(/^[-•*]\s+/, "").trim()).filter(Boolean);

/** Plain text with "## " headings. */
export function Prose({ text }: { text: string }) {
  return <div className="prose">{paragraphs(text).map((t, i) => (t.startsWith("## ") ? <h2 key={i}>{t.slice(3)}</h2> : <p key={i}>{t}</p>))}</div>;
}
