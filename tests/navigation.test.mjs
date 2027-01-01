import test from "node:test";
import assert from "node:assert/strict";
import {
  clear,
  colliders,
  aroundGuides,
  distance,
  guideGap,
  inside,
  onSite,
  lengthOf,
  pointRoute,
  project,
  route,
  slidePastGuides,
} from "../packages/world/navigation.ts";
import layout from "../packages/world/layout.json" with { type: "json" };
import content from "../packages/world/content.json" with { type: "json" };
test("manual and automatic movement respect all seven guide footprints", () => {
  const blocks = colliders(layout);
  for (const {
    at: [x, z],
    id,
  } of layout.guides) {
    const from = [x - 0.7, z],
      to = [x + 0.7, z];
    const stopped = slidePastGuides(from, [x - 0.3, z], layout.guides);
    assert.ok(Math.abs(distance(stopped, [x, z]) - guideGap) < 1e-6);
    const sliding = slidePastGuides(stopped, [x - 0.42, z + 0.11], layout.guides);
    assert.ok(sliding[1] > stopped[1] && distance(sliding, [x, z]) >= guideGap);
    for (const end of [to, [x + 0.7, z + 0.1], [x + 0.1, z - 0.65]]) {
      const path = aroundGuides([from, end], layout.guides);
      assert.deepEqual(path.at(-1), end);
      for (let i = 1; i < path.length; i++) {
        assert.ok(clear(path[i - 1], path[i], blocks, 0.29), id);
        const nearest = project([x, z], path[i - 1], path[i]);
        assert.ok(distance(nearest, [x, z]) >= guideGap - 1e-6, id);
      }
    }
    assert.deepEqual(aroundGuides([from, [x, z]], layout.guides), []);
    assert.deepEqual(aroundGuides([from, [x, z]], layout.guides, id), [from, [x, z]]);
  }
});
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
test("free walks use open ground and detour around buildings without changing the graph", () => {
  const map = structuredClone(layout);
  const blocks = colliders(layout);
  assert.deepEqual(pointRoute(map, layout.spawn, [1, 65]), [layout.spawn, [1, 65]]);
  for (const goal of [
    [0, 59],
    [0, 78],
    [NaN, 2],
    [-49, -76],
    [Infinity, 0],
  ])
    assert.deepEqual(pointRoute(map, layout.spawn, goal), []);
  const goal = [1, 52];
  const path = pointRoute(map, layout.spawn, goal);
  assert.ok(path.length >= 3);
  assert.deepEqual(path[0], layout.spawn);
  assert.deepEqual(path.at(-1), goal);
  for (let i = 1; i < path.length; i++) assert.ok(clear(path[i - 1], path[i], blocks, 0.26));
  assert.deepEqual(map, layout);
});
test("A* chooses the short path and rejects unknown stops", () => {
  assert.equal(lengthOf(route(layout, layout.spawn, "entrance")), 2.5);
  assert.equal(lengthOf(route(layout, layout.spawn, "ronie")), 7);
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
test("each of the seven guides has an introduction, a distinct meeting point and a tour stop", () => {
  const people = layout.guides.map((g) => content.places.find((p) => p.id === g.id));
  assert.deepEqual(
    people.map((p) => p.name),
    ["Ronie", "Ace", "Alexander", "Shane", "Mj Luis", "Cloed", "Kenn"],
  );
  assert.equal(new Set(layout.guides.map((g) => String(g.at))).size, 7);
  const mission = content.missions.find((m) => m.id === "meet");
  assert.deepEqual(new Set(mission.steps), new Set(people.map((p) => p.id)));
  for (const p of people) assert.ok(p.description.includes(p.name));
});
