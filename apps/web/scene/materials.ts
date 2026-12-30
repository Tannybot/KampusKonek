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
