import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { studentMotion } from "../apps/web/scene/studentMotion.ts";

// Exercise Three's real skinning and animation mixer without a DOM image decoder.
// The browser tests render the unmodified files, including their embedded maps.
async function load(name) {
  const bytes = readFileSync("apps/web/public/students/" + name + ".glb");
  const end = 20 + bytes.readUInt32LE(12);
  const data = JSON.parse(bytes.toString("utf8", 20, end));
  data.images = [];
  data.textures = [];
  for (const m of data.materials) delete m.pbrMetallicRoughness.baseColorTexture;
  const json = Buffer.from(JSON.stringify(data).padEnd(end - 20));
  return new GLTFLoader().parseAsync(
    Buffer.concat([bytes.subarray(0, 20), json, bytes.subarray(end)]).buffer,
    "",
  );
}

for (const name of ["male", "female"]) {
  test(name + " contacts the floor and travels one calibrated stride per cycle", async () => {
    const { scene, animations } = await load(name);
    const mixer = new T.AnimationMixer(scene);
    const shoe = scene.getObjectByName("Leather");
    const foot = scene.getObjectByName("FootR");
    const v = new T.Vector3();
    for (const clip of animations) {
      const action = mixer.clipAction(clip).play();
      for (let i = 0; i < 64; i++) {
        const t = i / 64;
        mixer.setTime(clip.duration * t);
        scene.updateMatrixWorld();
        let floor = Infinity;
        for (let j = 0; j < shoe.geometry.attributes.position.count; j++)
          floor = Math.min(floor, shoe.getVertexPosition(j, v).y);
        assert.ok(floor >= -0.005, clip.name + " penetration " + floor + " at " + t);
        assert.ok(floor < (clip.name === "Run" ? 0.1 : 0.012), clip.name + " lift " + floor);
        const running = clip.name === "Run";
        if ((running || clip.name === "Walk") && t <= (running ? 0.09 : 0.155)) {
          const drift = foot.getWorldPosition(v).z + t * (running ? 2.88 : 1.6);
          assert.ok(Math.abs(drift) < 0.003, clip.name + " foot drift " + drift);
        }
      }
      action.stop();
    }
  });

  test(
    name + " blends a stop, turns without resetting the gait and raises the greeting hand",
    async () => {
      const { scene, animations } = await load(name);
      const animate = studentMotion(scene, animations, 1, 0);
      const dt = 1 / 60;
      const head = scene.getObjectByName("Head");
      const eyes = scene.getObjectByName("Eyes");
      const brows = scene.getObjectByName("Brows");
      const smile = scene.getObjectByName("Smile");
      const restBrow = brows.position.y;
      const restSmile = smile.position.y;
      const hand = scene.getObjectByName("HandR");
      const foot = scene.getObjectByName("FootR");
      const pos = (bone) => bone.getWorldPosition(new T.Vector3());
      let peak = 0;
      let blink = 1;
      let previous = pos(hand);
      let contact;
      for (let i = 0; i < 390; i++) {
        const speed = i < 60 ? 3.15 : i < 120 ? 5.9 : 0;
        const turn = i >= 130 && i < 190 ? 1 : i >= 190 && i < 250 ? -1 : 0;
        animate(i * dt, dt, speed, turn, i >= 260);
        scene.updateMatrixWorld();
        const point = pos(hand);
        blink = Math.min(blink, eyes.scale.y);
        assert.ok(previous.distanceTo(point) < 0.21, "wrist jump at " + i);
        if (i === 180) {
          assert.ok(head.rotation.y > 0.09);
          contact = pos(foot);
        }
        if (i === 245) {
          assert.ok(head.rotation.y < -0.09);
          assert.ok(pos(foot).distanceTo(contact) < 0.003);
        }
        if (i >= 260) peak = Math.max(peak, point.y);
        if (i === 305) {
          assert.ok(brows.position.y > restBrow + 0.002);
          assert.ok(smile.position.y > restSmile + 0.002);
        }
        previous = point;
      }
      assert.ok(peak > 1.45, "greeting hand only reached " + peak);
      assert.ok(blink < 0.1);
      assert.ok(pos(hand).y < 1);
    },
  );
}
