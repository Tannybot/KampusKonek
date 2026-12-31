import * as T from "three";
import { site } from "./site";
import { eastWing } from "./eastWing";
import { paint } from "./materials";

export type Part = (
  color: string,
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
  depth: number,
  yaw?: number,
  pitch?: number,
  roll?: number,
) => void;

// Repeated wall bays and the east façade share their draw calls in all views.
export function campusEdge(low: boolean) {
  const group = new T.Group();
  group.name = "Campus perimeter and Magallanes wing";
  const instance = new T.Object3D();
  const material = new T.MeshLambertMaterial();
  function batch(geometry: T.BufferGeometry) {
    const matrices: T.Matrix4[] = [],
      colors: T.Color[] = [];
    const add: Part = (c, x, y, z, w, h, d, yaw = 0, pitch = 0, roll = 0) => {
      instance.position.set(x, y, z);
      instance.rotation.set(pitch, yaw, roll, "YXZ");
      instance.scale.set(w, h, d);
      instance.updateMatrix();
      matrices.push(instance.matrix.clone());
      colors.push(new T.Color(c));
    };
    function finish() {
      const mesh = new T.InstancedMesh(geometry, material, matrices.length);
      matrices.forEach((m, i) => {
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, colors[i]);
      });
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
    }
    return { add, finish };
  }
  const blocks = batch(new T.BoxGeometry());
  const cylinders = batch(new T.CylinderGeometry(0.5, 0.5, 1, low ? 12 : 20));
  perimeter(blocks.add, low);
  eastWing(group, blocks.add, cylinders.add, low);
  blocks.finish();
  cylinders.finish();
  const sign = paint(512, 64, (ctx) => {
    ctx.fillStyle = "#145846";
    ctx.fillRect(0, 0, 512, 64);
    ctx.font = "bold 48px Arial";
    ctx.fillStyle = "#fff9df";
    ctx.textAlign = "center";
    ctx.fillText("EXIT GATE 2", 256, 49);
  });
  const panel = new T.PlaneGeometry(6.65, 0.81);
  const lettering = new T.MeshBasicMaterial({ map: sign });
  for (const side of [-1, 1]) {
    const board = new T.Mesh(panel, lettering);
    board.rotation.y = site.exit.angle + (side * Math.PI) / 2;
    board.position.set(
      site.exit.x + Math.cos(site.exit.angle) * 0.455 * side,
      4.1,
      site.exit.z - Math.sin(site.exit.angle) * 0.455 * side,
    );
    group.add(board);
  }
  return group;
}

function perimeter(box: Part, low: boolean) {
  const green = "#145846",
    jade = "#23755a",
    gold = "#eeb443";
  const plaster = "#f2eedf",
    concrete = "#b3bab2",
    shadow = "#718286";
  for (const { a, b, style } of site.walls) {
    const dx = b[0] - a[0],
      dz = b[1] - a[1];
    const length = Math.hypot(dx, dz),
      rotation = Math.atan2(-dz, dx);
    // All solids sit outside the traced boundary. Its inside face is the
    // same half-plane used by the player controller and route planner.
    function piece(c: string, s: number, y: number, w: number, h: number, d: number, out = 0.2) {
      box(
        c,
        a[0] + (s * dx + out * dz) / length,
        y,
        a[1] + (s * dz - out * dx) / length,
        w,
        h,
        d,
        rotation,
      );
    }
    const corner = a[0] === site.front.end && b[0] === site.front.end;
    if (corner) {
      // Here the tower itself forms the boundary. A low continuous footing
      // leaves the stair windows and the orange louvre screen exposed.
      piece(shadow, length / 2, 0.29, length, 0.66, 0.47, 0.24);
      piece(concrete, length / 2, 0.65, length, 0.1, 0.5, 0.25);
      continue;
    }
    const front = style === "front",
      street = style === "street";
    const top = front ? 1.12 : street ? 2.06 : 2.46;
    const solid = front ? 0.42 : street ? 1.4 : top - 0.12;
    const count = Math.ceil(length / (front ? 4.25 : 3.8));
    const step = length / count,
      mid = length / 2;
    piece(street ? "#ced3d0" : "#e2decf", mid, solid / 2 - 0.04, length, solid + 0.08, 0.24);
    piece(street ? shadow : green, mid, 0.135, length, 0.34, 0.3);
    piece(plaster, mid, solid, length, 0.11, 0.32);
    if (street || front) {
      piece(green, mid, solid + 0.12, length, 0.085, 0.09);
      const bars = Math.ceil(step / (low ? 0.41 : 0.26));
      for (let i = 0; i < count * bars; i++) {
        if (i % bars) piece(green, (i * step) / bars, (solid + top) / 2, 0.05, top - solid, 0.055);
      }
    }
    piece(green, mid, top, length, 0.14, street || front ? 0.14 : 0.36);
    for (let i = 0; i <= count; i++) {
      const s = i * step;
      if (i === count && !front && !street) continue;
      if (street && Math.abs(a[1] + (dz * i) / count - site.exit.z) < 4) continue;
      const end = front && (i === 0 || i === count);
      const height = top + (end ? 0.34 : 0.1);
      piece(end ? jade : plaster, s, height / 2, end ? 0.54 : 0.33, height, 0.38);
      piece(green, s, height + 0.05, end ? 0.62 : 0.43, 0.12, 0.43, 0.215);
      if (!low || end) piece(gold, s, height - 0.08, end ? 0.55 : 0.34, 0.095, 0.4);
      if (!low && !front && i < count) {
        piece(concrete, s + step / 2, 0.44, step - 0.38, 0.12, 0.28);
      }
    }
  }

  // The gate and crossing follow the sloped street, not the world axes.
  const { exit } = site;
  const yaw = exit.angle - Math.PI / 2;
  for (const side of [-1, 1]) {
    const x = exit.x + Math.sin(exit.angle) * side * exit.halfWidth;
    const z = exit.z + Math.cos(exit.angle) * side * exit.halfWidth;
    box(plaster, x, 2, z, 0.76, 4, 0.7, yaw);
    box(jade, x, 2, z, 0.47, 4, 0.78, yaw);
    box(green, x, 0.42, z, 0.84, 0.84, 0.84, yaw);
    box(gold, x, 3.42, z, 0.8, 0.14, 0.81, yaw);
  }
  box(green, exit.x, 4.1, exit.z, 8.15, 0.95, 0.88, yaw);
  box(gold, exit.x, 4.62, exit.z, 8.35, 0.1, 0.98, yaw);
  box(jade, exit.x, 4.76, exit.z, 8.5, 0.18, 1.06, yaw);
}
