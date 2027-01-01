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
// Combined personal space of the two dressed rigs. Use the same boundary
// for manual motion, the planar fallback and automatic paths.
export const guideGap = 0.6;
type Guide = { at: Point; id: string };
export function slidePastGuides(from: Point, to: Point, guides: Guide[]) {
  for (const { at } of guides) {
    if (distance(to, at) >= guideGap) continue;
    const len = distance(from, at);
    if (!len) continue;
    const nx = (from[0] - at[0]) / len,
      nz = (from[1] - at[1]) / len;
    const inward = guideGap - (to[0] - at[0]) * nx - (to[1] - at[1]) * nz;
    to = [to[0] + inward * nx, to[1] + inward * nz];
  }
  return to;
}

// Guide nodes are leaves on the campus graph. A free walk or a projection
// onto an edge can still cross a guide. Join the two tangents with a short
// arc inside the clear ground surrounding each meeting point.
export function aroundGuides(path: Point[], guides: Guide[], destination = "") {
  if (path.length < 2) return path;
  const result = [path[0]];
  const radius = guideGap + 0.06;
  for (let i = 1; i < path.length; i++) {
    const end = path[i];
    const last = i === path.length - 1;
    if (!last && guides.some(({ at }) => distance(at, end) < guideGap)) continue;
    const origin = result[result.length - 1];
    if (distance(origin, end) < 0.001) continue;
    const crossings = guides.filter(({ at }) => distance(at, project(at, origin, end)) < guideGap);
    crossings.sort((a, b) => distance(origin, a.at) - distance(origin, b.at));
    for (const { at, id } of crossings) {
      const start = result[result.length - 1];
      if (last && destination === id) continue; // Stops at conversation distance.
      if (distance(at, project(at, start, end)) >= guideGap) continue;
      if (distance(end, at) < guideGap) return [];
      const angle = (p: Point) => Math.atan2(p[1] - at[1], p[0] - at[0]);
      const tangent = (p: Point) => Math.acos(Math.min(1, radius / distance(p, at)));
      const delta = angle(end) - angle(start);
      const turn = Math.atan2(Math.sin(delta), Math.cos(delta));
      const first = angle(start) + Math.sign(turn) * tangent(start);
      const arc = Math.sign(turn) * Math.max(0, Math.abs(turn) - tangent(start) - tangent(end));
      const steps = Math.max(1, Math.ceil(Math.abs(arc) / 0.65));
      for (let n = 0; n <= steps; n++) {
        const a = first + (arc * n) / steps;
        const p = [at[0] + radius * Math.cos(a), at[1] + radius * Math.sin(a)];
        if (distance(p, result[result.length - 1]) > 0.01) result.push(p);
      }
    }
    if (distance(result[result.length - 1], end) > 0.001) result.push(end);
  }
  return result;
}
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
      if (lo > hi) return true;
    }
    return false;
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
  const { nodes, edges } = map;
  const blocks = colliders(map);
  if (blocks.some((b) => inside(from, b))) return [];

  // An obstacle may hide the perpendicular projection while an endpoint is visible.
  // Keep the original edge order for ties, testing shared endpoints just once.
  const options: { i: number; j: number; p: Point; distance: number }[] = [];
  const endpoints = new Set<number>();
  for (const [i, j] of edges) {
    const p = project(from, nodes[i], nodes[j]);
    options.push({ i, j, p, distance: distance(from, p) });
    for (const index of [i, j]) {
      if (endpoints.has(index)) continue;
      endpoints.add(index);
      options.push({ i, j, p: nodes[index], distance: distance(from, nodes[index]) });
    }
  }
  options.sort((a, b) => a.distance - b.distance);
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
  // A* only needs the current node's neighbors. The temporary start is local
  // to this search, so free walks and simultaneous routes never edit the map.
  const points = [...nodes, near.p];
  const start = nodes.length;
  const neighbors = nodes.map(() => [] as number[]);
  for (const [a, b] of edges) {
    neighbors[a].push(b);
    neighbors[b].push(a);
  }
  neighbors.push([near.i, near.j]);
  const cost = points.map(() => Infinity),
    parent: number[] = [],
    open = new Set([start]);
  cost[start] = 0;
  const estimate = (i: number) => cost[i] + distance(points[i], points[goal]);
  while (open.size) {
    let cur = [...open].reduce((a, b) => (estimate(a) < estimate(b) ? a : b));
    if (cur === goal) {
      const path: Point[] = [];
      while (cur !== undefined) {
        path.unshift(points[cur]);
        cur = parent[cur];
      }
      return [from, ...via, ...path].filter((p, i, a) => !i || distance(p, a[i - 1]) > 0.01);
    }
    open.delete(cur);
    for (const next of neighbors[cur]) {
      const g = cost[cur] + distance(points[cur], points[next]);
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
  let length = 0;
  for (let i = 1; i < path.length; i++) length += distance(path[i - 1], path[i]);
  return length;
}
