/** A stored upload or a link to a picture elsewhere. */
export const imageUrl = (src: string) => (/^https?:/.test(src) ? src : `/api/files/${src}`);

/** Project picture, or an isometric city of blocks when there isn't one. */
export function Cover({ src, seed, alt = "" }: { src?: string; seed: string; alt?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  if (src) return <div className="cover"><img src={imageUrl(src)} alt={alt} loading="lazy" referrerPolicy="no-referrer" /></div>;
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const rnd = () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
  const W = 44, H = 25, n = 9;
  const blocks = [];
  for (let s = 0; s <= (n - 1) * 2; s++) for (let x = Math.max(0, s - n + 1); x <= Math.min(s, n - 1); x++) {
    const y = s - x, r = rnd(), spark = rnd() > 0.92;
    const far = Math.hypot(x - 4, y - 4);
    blocks.push({ x: (x - y) * W, y: (x + y) * H, z: 14 + r * Math.max(20, 190 - far * 38), spark });
  }
  return (
    <div className="cover drawn" aria-hidden>
      <svg viewBox="-400 -170 800 500" preserveAspectRatio="xMidYMid slice">
        {blocks.map((b, i) => (
          <g key={i} transform={`translate(${b.x} ${b.y - b.z})`} className={b.spark ? "sp" : undefined}>
            <path className="top" d={`M0 ${-H} L${W} 0 L0 ${H} L${-W} 0Z`} />
            <path className="left" d={`M${-W} 0 L0 ${H} V${H + b.z} L${-W} ${b.z}Z`} />
            <path className="right" d={`M${W} 0 L0 ${H} V${H + b.z} L${W} ${b.z}Z`} />
          </g>
        ))}
      </svg>
    </div>
  );
}
