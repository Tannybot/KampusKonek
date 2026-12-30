export type Point = number[];
export type Rect = number[]; // center x, center z, width, depth
export type Layout = {
  bounds: Rect;
  outline: Point[];
  props: Record<string, { points: Point[]; size: number[] }>;
  buildings: { rect: Rect }[];
  nodes: Point[];
  edges: number[][];
  targets: Record<string, number>;
};
// The traced site boundary is convex. Keep the player inside all sides.
export function onSite(map: Layout, p: Point, radius = 0.29) {
  return map.outline.every(([x, y], i) => {
    const q = map.outline[(i + 1) % map.outline.length];
    const dx = q[0] - x,
      dy = q[1] - y;
    return dx * (p[1] - y) - dy * (p[0] - x) >= radius * Math.hypot(dx, dy) - 1e-6;
  });
}
export function colliders(map: Layout): Rect[] {
  return [
    ...map.buildings.map((b) => b.rect),
    ...Object.values(map.props).flatMap((group) => group.points.map((p) => [...p, ...group.size])),
  ];
}
export const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const inside = ([x, z]: Point, [cx, cz, w, d]: Rect, r = 0) =>
  Math.abs(cx - x) < w / 2 + r && Math.abs(cz - z) < d / 2 + r;
export function project(p: Point, a: Point, b: Point) {
  const x = b[0] - a[0],
    z = b[1] - a[1];
  const t = Math.min(1, Math.max(0, ((p[0] - a[0]) * x + (p[1] - a[1]) * z) / (x * x + z * z)));
  return [a[0] + t * x, a[1] + t * z];
}
// Clip the segment against each expanded footprint. Never snap through a wall.
export function clear(a: Point, b: Point, blocks: Rect[], r = 0.32, allowGrazing = false) {
  return blocks.every((box) => {
    // A round character can graze a corner inside the square safety margin.
    // Reduce only that box's margin. Never remove its solid footprint.
    let margin = r;
    if (allowGrazing && inside(a, box, r + 1e-6)) {
      const gap = Math.max(
        Math.abs(a[0] - box[0]) - box[2] / 2,
        Math.abs(a[1] - box[1]) - box[3] / 2,
      );
      margin = Math.max(0, gap - 1e-6);
    }
    let lo = 0,
      hi = 1;
    for (let i = 0; i < 2; i++) {
      const v = b[i] - a[i],
        h = box[i + 2] / 2 + margin,
        d = box[i] - a[i];
      if (!v) {
        if (Math.abs(d) > h) return true;
        continue;
      }
      const t = (d - h) / v,
        u = (d + h) / v;
      lo = Math.max(lo, Math.min(t, u));
      hi = Math.min(hi, Math.max(t, u));
    }
    return lo > hi;
  });
}
export function route(map: Layout, from: Point, id: string): Point[] {
  const goal = map.targets[id];
  if (!Number.isInteger(goal)) return [];
  const [left, top, right, bottom] = map.bounds;
  if (
    !onSite(map, from, 0.25) ||
    from[0] < left ||
    from[0] > right ||
    from[1] < top ||
    from[1] > bottom
  )
    return [];
  const nodes = [...map.nodes],
    edges = [...map.edges],
    blocks = colliders(map);
  if (blocks.some((b) => inside(from, b))) return [];

  // An obstacle may hide the perpendicular projection while an endpoint is visible.
  const options = edges
    .flatMap(([i, j]) =>
      [project(from, nodes[i], nodes[j]), nodes[i], nodes[j]].map((p) => ({ i, j, p })),
    )
    .sort((a, b) => distance(from, a.p) - distance(from, b.p));
  let near = options.find((s) => clear(from, s.p, blocks, 0.26, true));
  let via: Point[] = [];
  if (!near) {
    // A tree can hide the whole path network. Test a short detour around one corner.
    const corners = blocks.flatMap(([x, z, w, d]) =>
      [-1, 1].flatMap((s) => [-1, 1].map((t) => [x + s * (w / 2 + 0.34), z + t * (d / 2 + 0.34)])),
    );
    corners.sort((a, b) => distance(from, a) - distance(from, b));
    for (const c of corners) {
      if (
        !onSite(map, c) ||
        c[0] < left + 0.4 ||
        c[0] > right - 0.4 ||
        c[1] < top + 0.4 ||
        c[1] > bottom - 0.4 ||
        !clear(from, c, blocks, 0.26, true)
      )
        continue;
      near = options.find((s) => clear(c, s.p, blocks, 0.26));
      if (near) {
        via = [c];
        break;
      }
    }
  }
  if (!near) return [];
  const start = nodes.push(near.p) - 1;
  edges.push([start, near.i], [start, near.j]);
  const cost = nodes.map(() => Infinity),
    parent: number[] = [],
    open = new Set([start]);
  cost[start] = 0;
  const estimate = (i: number) => cost[i] + distance(nodes[i], nodes[goal]);
  while (open.size) {
    let cur = [...open].reduce((a, b) => (estimate(a) < estimate(b) ? a : b));
    if (cur === goal) {
      const path: Point[] = [];
      while (cur !== undefined) {
        path.unshift(nodes[cur]);
        cur = parent[cur];
      }
      return [from, ...via, ...path].filter((p, i, a) => !i || distance(p, a[i - 1]) > 0.01);
    }
    open.delete(cur);
    for (const [a, b] of edges) {
      if (cur !== a && cur !== b) continue;
      const next = cur === a ? b : a,
        g = cost[cur] + distance(nodes[cur], nodes[next]);
      if (g < cost[next]) {
        parent[next] = cur;
        cost[next] = g;
        open.add(next);
      }
    }
  }
  return [];
}
// Use a temporary goal so free walking never changes the shared campus graph.
export function pointRoute(map: Layout, from: Point, goal: Point): Point[] {
  const [left, top, right, bottom] = map.bounds;
  const blocks = colliders(map);
  if (
    !onSite(map, from) ||
    !onSite(map, goal) ||
    goal[0] < left + 0.4 ||
    goal[0] > right - 0.4 ||
    goal[1] < top + 0.4 ||
    goal[1] > bottom - 0.4 ||
    blocks.some((b) => inside(from, b) || inside(goal, b, 0.3))
  )
    return [];
  if (clear(from, goal, blocks, 0.29, true)) return [from, goal];

  const index = map.nodes.length;
  const links = map.nodes.flatMap((node, i) =>
    clear(goal, node, blocks, 0.29) ? [[i, index]] : [],
  );
  if (!links.length) return [];
  const path = route(
    {
      ...map,
      nodes: [...map.nodes, goal],
      edges: [...map.edges, ...links],
      targets: { point: index },
    },
    from,
    "point",
  );
  // Skip graph turns wherever the next stretch of ground is clear.
  const result: Point[] = [];
  for (let i = 0; i < path.length; ) {
    const p = path[i];
    result.push(p);
    let j = path.length - 1;
    while (j > i + 1 && !clear(p, path[j], blocks, 0.29, true)) j--;
    i = Math.max(i + 1, j);
  }
  return result;
}
export function lengthOf(path: Point[]) {
  return path.slice(1).reduce((d, p, i) => d + distance(p, path[i]), 0);
}
