import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { preset, restoreCharacter, uniform } from "../apps/web/lib/character.ts";

test("students keep the official uniform across presets and older styles migrate unchanged", () => {
  const female = { ...preset(0), student: 1, cut: 3 };
  assert.equal(female.outfit, uniform);
  assert.deepEqual(restoreCharacter(female), female);
  assert.equal(preset(4, female).student, 1);
  assert.equal(preset(4, female).outfit, uniform);
  const { student, ...old } = { ...female, outfit: 2 };
  assert.deepEqual(restoreCharacter(old), { ...old, student: 0 });
  assert.equal(restoreCharacter({ ...female, student: 42 }), null);
  assert.equal(restoreCharacter({ student }), null);
});

const seal = readFileSync("apps/web/public/snsu-seal.png");
const load = (name) => {
  const data = readFileSync("apps/web/public/students/" + name + ".glb");
  assert.equal(data.toString("ascii", 0, 4), "glTF");
  assert.equal(data.readUInt32LE(4), 2);
  assert.equal(data.readUInt32LE(8), data.length);
  const end = 20 + data.readUInt32LE(12);
  const doc = JSON.parse(data.toString("utf-8", 20, end));
  const view = (index) => {
    const { byteOffset = 0, byteLength } = doc.bufferViews[index];
    return data.subarray(end + 8 + byteOffset, end + 8 + byteOffset + byteLength);
  };
  assert.deepEqual(view(doc.images.find((i) => i.name === "SNSU").bufferView), seal);
  return { doc, view };
};
const library = load("wardrobe").doc;
const joints = (model) => model.skins[0].joints.map((index) => model.nodes[index].name);
for (const name of ["male", "female"]) {
  test(
    name + " GLB includes a compatible skeleton, normalized skin, indexed UVs and motion",
    () => {
      const { doc, view } = load(name);
      assert.deepEqual(joints(doc), joints(library));
      assert.deepEqual(
        doc.animations.map((a) => a.name),
        ["Idle", "Walk", "Run", "TurnLeft", "TurnRight", "Interact"],
      );
      assert.ok(doc.nodes.some((n) => n.name === "Print_ID"));
      for (const node of doc.nodes.filter((n) => n.mesh !== undefined)) {
        assert.equal(node.skin, 0);
        for (const { attributes: a, indices } of doc.meshes[node.mesh].primitives) {
          assert.ok(doc.accessors[indices].count > 0);
          const count = doc.accessors[a.POSITION].count;
          for (const field of ["NORMAL", "TEXCOORD_0", "JOINTS_0", "WEIGHTS_0"])
            assert.equal(doc.accessors[a[field]].count, count);
          const weights = doc.accessors[a.WEIGHTS_0];
          assert.equal(weights.normalized, true);
          const bytes = view(weights.bufferView);
          const indicesByVertex = view(doc.accessors[a.JOINTS_0].bufferView);
          for (let i = 0; i < bytes.length; i++) {
            assert.ok(indicesByVertex[i] < doc.skins[0].joints.length);
            if (!bytes[i]) assert.equal(indicesByVertex[i], 0);
          }
          for (let k = 0; k < bytes.length; k += 4)
            assert.equal(bytes[k] + bytes[k + 1] + bytes[k + 2] + bytes[k + 3], 255);
        }
      }
      for (const clip of doc.animations) {
        assert.ok(
          clip.channels.some(
            (c) => doc.nodes[c.target.node].name === "Hips" && c.target.path === "translation",
          ),
        );
        for (const sampler of clip.samplers) {
          const track = doc.accessors[sampler.output];
          assert.equal(track.count, doc.accessors[sampler.input].count);
          const bytes = view(track.bufferView);
          const frame = bytes.length / track.count;
          for (let k = 0; k < frame; k += 4)
            assert.ok(
              Math.abs(bytes.readFloatLE(k) - bytes.readFloatLE(bytes.length - frame + k)) < 1e-5,
            );
        }
      }
    },
  );
}
