// Shared plan geometry for the SVG and both Three.js views. All distances are
// in plan units. An edge follows the clockwise outline (positive z is south).
type Point = number[];
type Plan = {
  outline: Point[];
  street: Point[];
  buildings: { id: string; rect: number[] }[];
  nodes: Point[];
  targets: Record<string, number>;
};
export const isFront = (id: string) => id.startsWith("front-") || id === "corner";
export const isEastWing = (id: string) =>
  /^east-\d+$/.test(id) || ["paint", "print", "maintenance", "east-store"].includes(id);

export function sitePlan(plan: Plan) {
  const row = plan.buildings.filter((b) => isFront(b.id)).map((b) => b.rect);
  const left = Math.max(...row.filter(([x]) => x < 0).map(([x, , w]) => x + w / 2));
  const right = Math.min(...row.filter(([x]) => x > 0).map(([x, , w]) => x - w / 2));
  const front = {
    left,
    right,
    x: (left + right) / 2,
    z: row[0][1] + row[0][3] / 2,
    depth: row[0][3],
    end: Math.max(...row.map(([x, , w]) => x + w / 2)),
  };
  const [start, end] = plan.street;
  const slope = (end[0] - start[0]) / (end[1] - start[1]);
  const streetX = (z: number) => start[0] + slope * (z - start[1]);
  const angle = Math.atan(slope);
  const exitZ = plan.nodes[plan.targets.exit][1];
  const exit = { x: streetX(exitZ), z: exitZ, halfWidth: 3.64, angle };
  const dz = Math.cos(angle) * exit.halfWidth;
  const wing = plan.buildings.filter((b) => isEastWing(b.id)).map((b) => b.rect);
  const east = {
    west: Math.min(...wing.map(([x, , w]) => x - w / 2)),
    north: Math.min(...wing.map(([, z, , d]) => z - d / 2)),
    south: Math.max(...wing.map(([, z, , d]) => z + d / 2)),
  };
  const walls: { a: Point; b: Point; style: "front" | "street" | "solid" }[] = [];
  // Split the two edges at the actual gate jambs. Keep the access lanes open.
  for (const [index, a] of plan.outline.entries()) {
    const b = plan.outline[(index + 1) % plan.outline.length];
    if (a[0] === start[0] && a[1] === start[1]) {
      walls.push(
        { a, b: [streetX(exitZ - dz), exitZ - dz], style: "street" },
        { a: [streetX(exitZ + dz), exitZ + dz], b, style: "street" },
      );
    } else if (a[1] === b[1] && a[1] >= front.z) {
      walls.push({ a, b: [right, a[1]], style: "front" }, { a: [left, a[1]], b, style: "front" });
    } else walls.push({ a, b, style: "solid" });
  }
  return { walls, exit, front, east, streetX };
}

// The player is constrained by onSite. Limit the follow camera separately so
// it can look through a gate but never backs through a perimeter panel.
export function wallClearance(
  walls: ReturnType<typeof sitePlan>["walls"],
  x: number,
  z: number,
  dx: number,
  dz: number,
  arm: number,
) {
  for (const { a, b } of walls) {
    const sx = b[0] - a[0],
      sz = b[1] - a[1];
    const toward = dx * sz - dz * sx;
    if (toward <= 0) continue;
    const t = ((a[0] - x) * sz - (a[1] - z) * sx) / toward;
    if (t < 0 || t > arm + 0.24) continue;
    const u = ((a[0] - x) * dz - (a[1] - z) * dx) / toward;
    if (u >= 0 && u <= 1) arm = Math.max(0, t - 0.24);
  }
  return arm;
}
