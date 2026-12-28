import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { word, type Post, type SiteText } from "@/lib/collections";

/** The text of a post. Raw HTML in it is ignored, never run. */
export function Article({ text }: { text: string }) {
  return (
    <div className="prose article">
      <Markdown remarkPlugins={[remarkGfm]} skipHtml components={{
        h1: ({ children }) => <h2>{children}</h2>, // the title is the page's only h1
        a: ({ href, children }) => <a href={href} {...(/^https?:/.test(href ?? "") ? { target: "_blank", rel: "noreferrer" } : {})}>{children}</a>,
        // eslint-disable-next-line @next/next/no-img-element
        img: ({ src, alt }) => <img src={typeof src === "string" ? src : undefined} alt={alt ?? ""} loading="lazy" referrerPolicy="no-referrer" />,
        pre: ({ children }) => <pre tabIndex={0}>{children}</pre>,
        table: ({ children }) => <div className="table" tabIndex={0}><table>{children}</table></div>,
      }}>{text}</Markdown>
    </div>
  );
}

/** Date and reading time. */
export function PostMeta({ post, site }: { post: Post; site: SiteText }) {
  const minutes = Math.max(1, Math.round(post.body.split(/\s+/).length / 220));
  const read = word(site, "blogRead").replaceAll("{minutes}", String(minutes));
  if (!post.date && !read) return null;
  return (
    <ul className="post-meta">
      {post.date && <li><time dateTime={post.date}>{new Date(post.date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}</time></li>}
      {read && <li>{read}</li>}
    </ul>
  );
}
