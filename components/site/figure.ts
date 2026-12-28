// A developer at a desk, in blocks. x points at the monitor, y up, z toward us.
export type Tint = "main" | "spark" | "deep" | "pale" | "skin" | "lip" | "hair" | "screen";
/** 0 still, 1 head, 2 and 3 the typing hands. */
export type Voxel = { x: number; y: number; z: number; tint: Tint; part: 0 | 1 | 2 | 3 };

export const NECK = { x: 0, y: 14.5, z: 0 };
export const SCREEN = { x: 14.5, y: 13, z: 0 };

export function developer(): Voxel[] {
  const map = new Map<string, Voxel>();
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, tint: Tint, part: Voxel["part"] = 0) => {
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) map.set(`${x},${y},${z}`, { x, y, z, tint, part });
  };
  const both = (f: (side: 1 | -1) => void) => { f(1); f(-1); };
  const span = (side: number, a: number, b: number): [number, number] => (side > 0 ? [a, b] : [-b, -a]);

  // chair
  box(-5, 2, 2, 2, -4, 4, "deep"); box(-6, -6, 3, 12, -3, 3, "deep"); box(-2, -1, -4, 1, 0, 0, "deep");
  box(-5, 2, -5, -5, 0, 0, "deep"); box(-2, -1, -5, -5, -4, 4, "deep");
  // legs and shoes
  both((s) => { const [a, b] = span(s, 1, 3); box(-3, 5, 3, 4, a, b, "deep"); box(4, 5, -4, 2, a, b, "deep"); box(4, 8, -5, -5, a, b, "pale"); });
  // hoodie, with a stripe
  box(-4, 1, 5, 13, -4, 4, "main"); box(-4, 1, 9, 9, -4, 4, "spark"); box(-5, -4, 12, 13, -2, 2, "main");
  // arms reaching for the keyboard
  both((s) => {
    const [a, b] = span(s, 5, 6), [c, d] = span(s, 3, 4);
    box(-2, 0, 8, 12, a, b, "main"); box(-1, 7, 8, 9, a, b, "main"); box(8, 10, 8, 8, c, d, "skin", s > 0 ? 2 : 3);
  });
  // head
  box(-1, 1, 14, 14, -1, 1, "skin");
  box(-3, 3, 15, 21, -3, 3, "skin", 1);
  box(-4, -3, 16, 22, -3, 3, "hair", 1); box(-3, 3, 21, 22, -3, 3, "hair", 1); box(4, 4, 21, 22, -2, 3, "hair", 1);
  box(-2, -1, 18, 20, -3, -3, "hair", 1); box(-2, -1, 18, 20, 3, 3, "hair", 1);
  both((s) => { const z = s * 2; box(3, 3, 18, 18, Math.min(z, z), z, "hair", 1); box(3, 3, 20, 20, z, z, "hair", 1); });
  box(4, 4, 17, 17, 0, 0, "skin", 1); box(3, 3, 16, 16, -1, 1, "lip", 1);
  // headphones
  both((s) => box(-1, 1, 17, 19, s * 4, s * 4, "spark", 1)); both((s) => box(0, 0, 20, 23, s * 4, s * 4, "spark", 1)); box(0, 0, 23, 23, -4, 4, "spark", 1);
  // desk, screen, keyboard, mug
  box(6, 20, 6, 6, -8, 8, "pale"); both((s) => { box(19, 19, -5, 5, s * 7, s * 7, "deep"); box(8, 8, -5, 5, s * 7, s * 7, "deep"); });
  box(16, 16, 9, 18, -7, 7, "deep"); box(15, 15, 10, 17, -6, 6, "screen"); box(17, 17, 7, 10, 0, 0, "deep"); box(16, 18, 7, 7, -2, 2, "deep");
  box(17, 17, 13, 14, -1, 1, "spark");
  box(9, 11, 7, 7, -4, 4, "deep"); box(12, 13, 7, 8, 6, 7, "spark");

  // Blocks buried on every side are never seen, so they are left out.
  const at = (x: number, y: number, z: number) => map.has(`${x},${y},${z}`);
  return [...map.values()].filter((v) => v.part === 1 || !(at(v.x + 1, v.y, v.z) && at(v.x - 1, v.y, v.z) && at(v.x, v.y + 1, v.z) && at(v.x, v.y - 1, v.z) && at(v.x, v.y, v.z + 1) && at(v.x, v.y, v.z - 1)))
    .filter((v) => v.part !== 1 || !(["x", "y", "z"] as const).every((k) => { const d = { x: 0, y: 0, z: 0, [k]: 1 }; return at(v.x + d.x, v.y + d.y, v.z + d.z) && at(v.x - d.x, v.y - d.y, v.z - d.z); }));
}
