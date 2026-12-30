import test from "node:test";
import assert from "node:assert/strict";
import {
  clear,
  colliders,
  distance,
  inside,
  onSite,
  lengthOf,
  route,
} from "../packages/world/navigation.ts";
import layout from "../packages/world/layout.json" with { type: "json" };
import content from "../packages/world/content.json" with { type: "json" };
test("all destinations are reachable by collision-free paths", () => {
  const blocks = colliders(layout);
  for (const origin of [layout.spawn, ...layout.nodes])
    for (const [id, index] of Object.entries(layout.targets)) {
      const path = route(layout, origin, id);
      assert.deepEqual(path[0], origin);
      assert.deepEqual(path.at(-1), layout.nodes[index]);
      for (let i = 1; i < path.length; i++) {
        assert.ok(clear(path[i - 1], path[i], blocks));
        assert.ok(distance(path[i], path[i - 1]) > 0);
      }
    }
});
test("A* chooses the short path and rejects unknown stops", () => {
  assert.equal(lengthOf(route(layout, layout.spawn, "entrance")), 2.5);
  assert.equal(lengthOf(route(layout, layout.spawn, "maya")), 7);
  assert.deepEqual(route(layout, layout.spawn, "missing"), []);
});
test("entrance, street and landmark centers stay registered to the plan", () => {
  const pixel = ([x, z]) => [x * 4 + 202, z * 4 + 308];
  assert.deepEqual(pixel(layout.spawn), [202, 595]);
  assert.deepEqual(pixel(layout.nodes[layout.targets.exit]), [371, 353]);
  for (const [key, place] of Object.entries({
    library: [184, 221],
    canteen: [49.5, 267.5],
    registrar: [281, 496],
    clinic: [245.5, 266],
    garage: [284, 214.5],
    "student-east": [279, 538],
    "student-west": [117.5, 538],
  })) {
    assert.deepEqual(pixel(layout.buildings.find((b) => b.id === key).rect), place);
  }
  for (const p of layout.nodes) assert.ok(onSite(layout, p));
  assert.deepEqual(route(layout, [48, -64], "library"), []);
});
test("a walk from the entrance must pass around the student center and lab rows", () => {
  const path = route(layout, layout.spawn, "library");
  assert.ok(!clear(layout.spawn, path.at(-1), colliders(layout)));
  assert.ok(path.some(([x, z]) => z === 52 && Math.abs(x) > 25));
  for (const p of [
    [-0.45, 68],
    [-14.3, 10.5],
    [10.3, 19.45],
    [19, 25.45],
  ]) {
    assert.ok(!colliders(layout).some((b) => inside(p, b, 0.29)));
    assert.ok(route(layout, p, "registrar").length > 1);
  }
});
test("the directory and tours reference only known stops", () => {
  assert.deepEqual(new Set(content.places.map((p) => p.id)), new Set(Object.keys(layout.targets)));
  for (const m of content.missions)
    for (const s of m.steps) assert.ok(Object.hasOwn(layout.targets, s));
});
test("a player can rejoin the network while freely exploring", () => {
  const blocks = colliders(layout);
  const queue = [layout.spawn],
    seen = new Set([String(layout.spawn)]);
  for (const p of queue) {
    const path = route(layout, p, "entrance");
    assert.deepEqual(path.at(-1), layout.nodes[layout.targets.entrance], "stranded at " + p);
    for (const [i, j] of [
      [-1, 0],
      [0, -1],
      [1, 0],
      [0, 1],
    ]) {
      const q = [p[0] + i, p[1] + j];
      if (seen.has(String(q)) || !onSite(layout, q) || !clear(p, q, blocks, 0.29)) continue;
      seen.add(String(q));
      queue.push(q);
    }
  }
  assert.ok(seen.size > 4000);
});
test("grazing the safety margin permits retreat but never a path through the building", () => {
  const blocks = [[0, 0, 4, 4]];
  assert.ok(clear([2.2, 2.2], [3, 3], blocks, 0.26, true));
  assert.ok(!clear([2.2, 2.2], [-3, -3], blocks, 0.26, true));
});
