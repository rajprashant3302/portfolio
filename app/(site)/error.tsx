"use client";
export default function SiteError({ reset }: { reset: () => void }) {
  return (
    <section className="block page">
      <h1 className="title">This page didn&apos;t load</h1>
      <p className="lead">The content couldn&apos;t be reached. This is usually brief.</p>
      <p className="btns"><button className="btn solid" onClick={reset}>Try again</button></p>
    </section>
  );
}
