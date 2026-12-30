import test from "node:test";
import assert from "node:assert/strict";
import content from "../packages/world/content.json" with { type: "json" };
import { challengeFor, collection, progress, tryStamp } from "../apps/web/lib/passport.ts";

test("every mission requires real visits and the correct answer, and stamps only once", () => {
  let stamps = {};
  for (const m of content.missions) {
    const q = challengeFor(m, content);
    assert.equal(new Set(q.choices).size, 3);
    assert.ok(q.choices.every((id) => m.steps.includes(id)));
    assert.ok(q.choices.includes(q.answer));
    const missing = m.steps.slice(1);
    assert.equal(tryStamp(m, q.answer, content, [...missing, ...missing], stamps), stamps);
    for (const wrong of q.choices.filter((id) => id !== q.answer))
      assert.equal(tryStamp(m, wrong, content, m.steps, stamps), stamps);
    stamps = tryStamp(m, q.answer, content, m.steps, stamps);
    assert.ok(progress(m, m.steps, stamps).date);
    assert.equal(tryStamp(m, q.answer, content, m.steps, stamps), stamps);
  }
  const saved = JSON.parse(JSON.stringify(stamps));
  const { ready, earned } = collection(
    content,
    content.places.map((p) => p.id),
    saved,
  );
  assert.equal(earned, content.missions.length);
  assert.equal(ready, false);
});
test("prior check-ins unlock challenges, including shared stops, without granting unearned stamps", () => {
  const [tour, services] = content.missions;
  const result = collection(content, tour.steps, {});
  assert.equal(result.ready, true);
  assert.equal(result.earned, 0);
  assert.equal(result.pages.find((p) => p.mission === services).count, 1);
});
test("custom single-stop missions can be stamped, renamed and rerouted", () => {
  const m = { id: "custom", name: "Arrive", badge: "Welcome", steps: ["entrance"] };
  const q = challengeFor(m, content);
  assert.equal(q.answer, m.steps[0]);
  assert.equal(new Set(q.choices).size, 3);
  const saved = tryStamp(m, q.answer, content, m.steps, {});
  assert.ok(progress({ ...m, name: "Hello" }, m.steps, saved).date);
  const reroute = { ...m, steps: ["library"] };
  assert.equal(progress(reroute, reroute.steps, saved).date, undefined);
});
