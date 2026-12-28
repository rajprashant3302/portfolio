"use client";
export default function PanelError({ reset }: { reset: () => void }) {
  return (
    <div className="card grid justify-items-start gap-4">
      <h1>That didn&apos;t load</h1>
      <p>The connection may have dropped. Anything you were writing is still on this device.</p>
      <div className="flex flex-wrap gap-2"><button className="btn btn-main" onClick={() => location.reload()}>Reload</button><button className="btn" onClick={reset}>Try again</button></div>
    </div>
  );
}
