import test from "node:test";
import assert from "node:assert/strict";
import { personalities, preset, validCharacter, randomLook } from "../apps/web/lib/character.ts";

test("personality presets and shuffles preserve player build and skin", () => {
  const base = { ...preset(0), skin: 4, build: 2 };
  for (const i of personalities.keys()) {
    const character = preset(i, base);
    const random = randomLook(character);
    for (const c of [character, random]) {
      assert.equal(c.skin, 4);
      assert.equal(c.build, 2);
      assert.equal(c.personality, i);
      assert.ok(validCharacter(c));
    }
  }
});
test("rejects incomplete or invalid saved styles before rendering", () => {
  const valid = preset(2);
  for (const field of Object.keys(valid))
    for (const invalid of [-1, 500, 1.2, null, undefined, "1"])
      assert.equal(validCharacter({ ...valid, [field]: invalid }), false);
  assert.equal(validCharacter(null), false);
});
