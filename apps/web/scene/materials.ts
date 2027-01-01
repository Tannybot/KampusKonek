import * as T from "three";
import { useLoader } from "@react-three/fiber";

// The same building gets the same shade in the overview and on foot.
const panels = ["#15583e", "#165f42", "#124f38", "#186346", "#165639"];
export const roof = {
  panel: (buildingIndex: number) => panels[buildingIndex % panels.length],
  flat: "#17583c",
  edge: "#103d2c",
  ridge: "#357956",
};

export function paint(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d")!);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function useSeal() {
  const texture = useLoader(T.TextureLoader, "/snsu-seal.png");
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.userData.shared = true;
  return texture;
}

// The two views share loader textures, but own their generated scene resources.
export function disposeTree(root: T.Object3D) {
  const resources = new Set<T.BufferGeometry | T.Material | T.Texture | T.InstancedMesh>();
  root.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    resources.add(o.geometry);
    const materials = Array.isArray(o.material) ? o.material : [o.material];
    for (const material of materials) {
      resources.add(material);
      if (material.map && !material.map.userData.shared) resources.add(material.map);
    }
    if (o instanceof T.InstancedMesh) resources.add(o);
  });
  resources.forEach((r) => r.dispose());
}
