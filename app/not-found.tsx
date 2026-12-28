import Link from "next/link";
export default function NotFound() {
  return (
    <main style={{ minHeight: "100svh", display: "grid", placeContent: "center", gap: 16, padding: 24, color: "light-dark(#17131f, #ece9f3)", fontFamily: "var(--font-body), sans-serif", fontSize: 20 }}>
      <h1 style={{ fontStretch: "125%", fontWeight: 800, fontSize: "clamp(5rem, 24vw, 15rem)", lineHeight: 0.9, letterSpacing: "-0.04em", margin: 0 }}>404</h1>
      <p style={{ margin: 0 }}>There is nothing at this address.</p>
      <Link href="/" style={{ color: "inherit", fontWeight: 700 }}>Go to the home page</Link>
    </main>
  );
}
