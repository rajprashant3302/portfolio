import { Dela_Gothic_One, Familjen_Grotesk } from "next/font/google";
import type { Metadata } from "next";
import { getProfile } from "@/lib/data";
import { iconUrl } from "@/lib/url";
import "./globals.css";

export const dynamic = "force-dynamic"; // always read fresh content from MongoDB

/** The tab icon is the owner's face. The address changes with the picture, so browsers fetch the new one. */
export async function generateMetadata(): Promise<Metadata> {
  const p = await getProfile().catch(() => null);
  const url = (size: number) => iconUrl(size, p);
  return { icons: { icon: [{ url: url(64), sizes: "64x64" }, { url: url(192), sizes: "192x192" }], apple: [{ url: url(180), sizes: "180x180" }] } };
}

const display = Dela_Gothic_One({ weight: "400", subsets: ["latin", "latin-ext"], variable: "--font-display" });
const text = Familjen_Grotesk({ subsets: ["latin", "latin-ext"], variable: "--font-body" });

// No saved choice means "follow the system". Runs before paint, so there is no flash.
const theme = `try{var t=localStorage.theme;if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch{}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${text.variable}`} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: theme }} />
        {children}
      </body>
    </html>
  );
}
