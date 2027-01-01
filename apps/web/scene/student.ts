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
  studentFile,
  uniform,
  type Character,
} from "@/lib/character";
import { studentMotion } from "./studentMotion";
import { looks } from "@/lib/guides";

const wardrobe = "/students/wardrobe.glb";

export function preloadGuides() {
  useLoader.preload(GLTFLoader, studentFile(0));
  useLoader.preload(GLTFLoader, wardrobe);
}

export function useStudent(look: Character) {
  const url = studentFile(look.student);
  const standard =
    look.outfit === uniform && !look.accessory && look.cut === (look.student ? 3 : 0);
  const base = useLoader(GLTFLoader, url);
  // Reuse the cached base on first visit. Load the extra pieces only on demand.
  const library = useLoader(GLTFLoader, standard ? url : wardrobe);
  return useMemo(() => dress(base, library, look), [base, library, look]);
}

export function useGuides(ids: string[]) {
  const base = useLoader(GLTFLoader, studentFile(0));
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
  const hair = "Hair_" + cut;
  const pieces = new Set<string>([hair]);
  if (!official) {
    for (const part of ["Cloth", "Leather", "Dye", "Seal"]) {
      pieces.add(part + "_Top" + outfit);
      pieces.add(part + "_Pants");
    }
    if (!outfit) pieces.add("Cloth_Sleeves");
  }
  if (accessory === 2) pieces.add("Leather_Phones");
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
    if (material.alphaTest > 0) material.alphaToCoverage = true;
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

  const animate = studentMotion(body, base.animations, height * scale, personality);
  function dispose() {
    skeleton.dispose();
    owned.forEach((material) => material.dispose());
  }
  return { rig, animate, dispose };
}
