import test from "node:test";
import assert from "node:assert/strict";
import layout from "../packages/world/layout.json" with { type: "json" };
import { sitePlan, wallClearance, isEastWing } from "../packages/world/site.ts";
import { distance, inside, onSite, route } from "../packages/world/navigation.ts";

const { front, exit, walls, east, streetX } = sitePlan(layout);

test("the campus perimeter follows the trace and breaks only at the two gates", () => {
  const length = layout.outline.reduce(
    (sum, p, i) => sum + distance(p, layout.outline[(i + 1) % layout.outline.length]),
    0,
  );
  let covered = 0;
  for (const { a, b } of walls) {
    assert.ok(onSite(layout, a, 0) && !onSite(layout, a, 0.01));
    assert.ok(onSite(layout, b, 0) && !onSite(layout, b, 0.01));
    const half = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    assert.ok(onSite(layout, half, 0) && !onSite(layout, half, 0.01));
    covered += distance(a, b);
  }
  assert.ok(Math.abs(length - covered - 2 * exit.halfWidth - (front.right - front.left)) < 1e-5);
  for (const z of [exit.z - 1.55, exit.z, exit.z + 1.55]) {
    assert.ok(layout.paths.some((rect) => inside([streetX(z), z], rect)));
  }
  for (const id of ["exit", "entrance"]) {
    const approach = layout.nodes[layout.targets[id]];
    assert.deepEqual(route(layout, layout.spawn, id).at(-1), approach);
    assert.equal(
      wallClearance(walls, ...approach, id === "exit" ? 1 : 0, id === "exit" ? 0 : 1, 5),
      5,
    );
  }
});

test("the camera retracts at solid walls on slanted and straight sides", () => {
  for (const { a, b } of walls) {
    const length = distance(a, b);
    const dx = (b[1] - a[1]) / length,
      dz = (a[0] - b[0]) / length;
    const x = (a[0] + b[0]) / 2 - dx,
      z = (a[1] + b[1]) / 2 - dz;
    const arm = wallClearance(walls, x, z, dx, dz, 5);
    assert.ok(arm > 0.7 && arm < 1);
    assert.equal(wallClearance(walls, x, z, -dx, -dz, 5), 5);
  }
});

test("the east wing stays between Exit Gate 2 and the main entrance access lane", () => {
  assert.ok(east.north > exit.z + exit.halfWidth);
  assert.ok(east.south < front.z - front.depth);
  assert.ok(east.west > front.right);
  for (const {
    rect: [x, z, w, d],
  } of layout.buildings.filter(({ id }) => isEastWing(id))) {
    assert.ok(x + w / 2 < streetX(z - d / 2));
  }
});
