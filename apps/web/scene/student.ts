import { useLoader } from "@react-three/fiber";
import { useMemo } from "react";
import * as T from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import {
  fabrics,
  hairColors,
  skinColors,
  proportions,
  uniform,
  type Character,
} from "@/lib/character";
import { looks } from "@/lib/guides";

const file = (student: number) => (student ? "/students/female.glb" : "/students/male.glb");
const wardrobe = "/students/wardrobe.glb";

export function useStudent(look: Character) {
  const url = file(look.student);
  const standard =
    look.outfit === uniform && !look.accessory && look.cut === (look.student ? 3 : 0);
  const base = useLoader(GLTFLoader, url);
  // Reuse the cached base on first visit. Load the extra pieces only on demand.
  const library = useLoader(GLTFLoader, standard ? url : wardrobe);
  return useMemo(() => dress(base, library, look), [base, library, look]);
}

export function useGuides(ids: string[]) {
  const base = useLoader(GLTFLoader, file(0));
  const library = useLoader(GLTFLoader, wardrobe);
  return useMemo(
    () => ids.map((id) => dress(base, library, looks[id].character, id)),
    [base, library, ids],
  );
}

function dress(base: GLTF, library: GLTF, look: Character, who = "player") {
  const { outfit, accessory, student, personality, build } = look;
  const official = outfit === uniform;
  const cut = accessory === 3 ? 7 : look.cut;
  const [breadth, height] = proportions[build];
  const rig = new T.Group();
  rig.name = who;
  const body = clone(base.scene);
  const scale = student ? 0.965 : 1;
  rig.scale.set(breadth * scale, height * scale, breadth * scale);
  // The controller and camera expect local -Z. Exported assets face glTF +Z.
  body.rotation.y = Math.PI;
  rig.add(body);
  const skeleton = (body.getObjectByName("Skin") as T.SkinnedMesh).skeleton;
  const eyes = body.getObjectByName("Eyes")!;
  const hair = "Hair_" + cut;
  const pieces = new Set<string>([hair]);
  if (!official) {
    for (const part of ["Cloth", "Leather", "Dye", "Seal"]) {
      pieces.add(part + "_Top" + outfit);
      pieces.add(part + "_Pants");
    }
    if (!outfit) pieces.add("Cloth_Sleeves");
  }
  if (accessory) pieces.add(["", "Leather_Glasses", "Dye_Phones", "Dye_Cap"][accessory]);

  for (const mesh of [...body.children]) {
    if (!(mesh instanceof T.SkinnedMesh)) continue;
    if (
      mesh.name.startsWith("Hair_")
        ? mesh.name !== hair
        : !official && !["Print", "Features", "Skin"].includes(mesh.name)
    )
      body.remove(mesh);
  }
  if (library !== base) {
    for (const source of library.scene.children) {
      if (
        source instanceof T.SkinnedMesh &&
        pieces.has(source.name) &&
        !body.getObjectByName(source.name)
      )
        body.add(source.clone());
    }
  }
  // Geometry and embedded textures belong to the loader cache. Each instance
  // owns its skeleton and tinted materials, including modular wardrobe pieces.
  const tinted: Record<string, string> = {
    Skin: skinColors[look.skin],
    Hair: hairColors[look.hair],
    Dye: fabrics[look.color],
  };
  const owned = new Map<string, T.MeshStandardMaterial>();
  for (const mesh of body.children) {
    if (!(mesh instanceof T.SkinnedMesh)) continue;
    mesh.bind(skeleton, mesh.bindMatrix);
    mesh.castShadow = mesh.receiveShadow = true;
    const material = mesh.material as T.MeshStandardMaterial;
    const tint = tinted[material.name];
    if (tint) {
      if (!owned.has(material.name)) {
        const copy = material.clone();
        copy.color.set(tint);
        owned.set(material.name, copy);
      }
      mesh.material = owned.get(material.name)!;
    }
  }

  const mixer = new T.AnimationMixer(body);
  const action = (name: string) => {
    const clip = T.AnimationClip.findByName(base.animations, name);
    if (!clip) throw new Error("Missing student animation " + name);
    const track = mixer.clipAction(clip).play();
    track.paused = true;
    return (progress: number, weight: number) => {
      track.time = progress * clip.duration;
      track.setEffectiveWeight(weight);
    };
  };
  const idle = action("Idle"),
    walk = action("Walk"),
    run = action("Run"),
    left = action("TurnLeft"),
    right = action("TurnRight"),
    interact = action("Interact");
  let phase = 0,
    weight = 0,
    sprint = 0,
    lean = 0,
    elapsed = 2,
    greeting = false;
  // Sample clips on a shared phase. The stride matches the ankle displacement
  // during ground contact and scales with the height of the rig.
  const energy = [1, 1.12, 1.04, 1.2, 0.87, 0.75][personality];
  function animate(t: number, dt: number, speed: number, turn = 0, greet = false) {
    const { damp, smoothstep, clamp } = T.MathUtils;
    weight = damp(weight, smoothstep(speed, 0, 1.25), 13, dt);
    sprint = damp(sprint, smoothstep(speed, 3.25, 5.8), 9, dt);
    lean = damp(lean, clamp(turn, -1, 1), 9, dt);
    const stride = (1.55 + sprint * 1.16) * height * scale;
    phase = (phase + dt * Math.min(2.25, speed / stride)) % 1;
    const time = t * energy + personality * 0.67;
    if ((greet && !greeting) || (personality === 1 && elapsed > 7 && weight < 0.05)) elapsed = 0;
    greeting = greet;
    elapsed += dt;
    const progress = Math.min(1, elapsed / 1.84);
    const gesture = Math.min(1, Math.sin(Math.PI * progress) * 3) * (1 - weight);
    const turning = Math.abs(lean) * 0.32 * (1 - gesture);
    const rest = 1 - turning - gesture;
    idle((time / 3.7) % 1, rest * (1 - weight));
    walk(phase, rest * weight * (1 - sprint));
    run(phase, rest * weight * sprint);
    left(0.5, lean > 0 ? turning : 0);
    right(0.5, lean < 0 ? turning : 0);
    interact(progress, gesture);
    mixer.update(0);
    eyes.scale.y = 0.08 + 0.92 * smoothstep(Math.abs(Math.sin(time * 0.86 + 1)), 0.01, 0.073);
  }
  function dispose() {
    skeleton.dispose();
    owned.forEach((material) => material.dispose());
  }
  return { rig, animate, dispose };
}
