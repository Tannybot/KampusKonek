import * as T from "three";
import layout from "@world/layout.json";
import { isFront } from "@world/site";
import { frontBase as base, frontFloor as floor, frontHeight as top, site } from "./site";
import { paint, roof } from "./materials";

const units = layout.buildings.filter((b) => isFront(b.id)).map((b) => b.rect);
export const portalX = site.front.x,
  streetZ = site.front.z;
const half = (site.front.right - site.front.left) / 2;
const green = "#00643f",
  trim = "#00814f",
  gold = "#ed9c09",
  white = "#fffcf3";
export const gatewayAnchor = [portalX, top + 0.5, streetZ - 1.6];

// The dry passage is the actual gap between the two traced rows. Only the
// upper floors and canopy bridge it, preserving the walk graph under the gate.
export function entrance(seal: T.Texture, overview: boolean) {
  const group = new T.Group();
  group.name = "SNSU main entrance";
  group.position.set(portalX, 0, streetZ);
  const shapes = {
    block: new T.BoxGeometry(),
    cylinder: new T.CylinderGeometry(0.5, 0.5, 1, 16),
    pot: new T.CylinderGeometry(0.55, 0.38, 1, 8),
    leaf: new T.OctahedronGeometry(0.5),
    wheel: new T.TorusGeometry(0.31, 0.092, 8, 20),
  };
  type Kind = keyof typeof shapes;
  const batches = new Map<Kind, { c: T.Color; m: T.Matrix4 }[]>();
  const temp = new T.Object3D();
  function add(
    k: Kind,
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rz = 0,
    rx = 0,
    ry = 0,
  ) {
    temp.position.set(x, y, z);
    temp.rotation.set(rx, ry, rz, "YXZ");
    temp.scale.set(w, h, d);
    temp.updateMatrix();
    if (!batches.has(k)) batches.set(k, []);
    batches.get(k)!.push({ c: new T.Color(c), m: temp.matrix.clone() });
  }
  function box(
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rz = 0,
  ) {
    add("block", c, x, y, z, w, h, d, rz);
  }
  const surfaces = new Map<T.Texture, T.MeshBasicMaterial>();
  function panel(map: T.Texture, x: number, y: number, z: number, w: number, h: number, rot = 0) {
    if (!surfaces.has(map))
      surfaces.set(
        map,
        new T.MeshBasicMaterial({
          map,
          transparent: map === seal,
          alphaTest: map === seal ? 0.2 : 0,
        }),
      );
    const m = new T.Mesh(new T.PlaneGeometry(w, h), surfaces.get(map)!);
    m.position.set(x, y, z);
    m.rotation.y = rot;
    group.add(m);
  }
  const sky = paint(1024, 768, (ctx) => {
    const gradient = ctx.createLinearGradient(0, 0, 320, 768);
    gradient.addColorStop(0, "#3878bd");
    gradient.addColorStop(0.5, "#2961a6");
    gradient.addColorStop(1, "#0c386a");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 1024, 768);
    // Angular sky reflections under a regular curtain wall grid.
    for (const [x, y, w, h] of [
      [780, 60, 360, 180],
      [102, 0, 440, 230],
      [580, 230, 180, 73],
      [290, 190, 250, 62],
    ]) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(w, h);
      const glow = ctx.createRadialGradient(0, 0, 0.08, 0, 0, 1);
      glow.addColorStop(0, "#effaffbf");
      glow.addColorStop(1, "#e3f8ff00");
      ctx.fillStyle = glow;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    }
    for (let col = 0; col < 12; col++)
      for (let row = 0; row < 9; row++) {
        const x = (col * 1024) / 12,
          y = (row * 768) / 9,
          w = 1024 / 12,
          h = 768 / 9;
        ctx.fillStyle = ["#05214845", "#cdf7ff14", "#19366155", "#4fafff18", "#99d7ff33"][
          (col * 17 + row * 11 + col * row) % 5
        ];
        ctx.fillRect(x, y, w, h);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + w, y + h);
        ctx.lineTo(x, y + h);
        ctx.closePath();
        ctx.fillStyle = "#08245225";
        ctx.fill();
        ctx.strokeStyle = "#0c2854";
        ctx.lineWidth = 3.25;
        ctx.strokeRect(x, y, w, h);
      }
  });
  function curtain(center: number, width: number, major: boolean) {
    const h = floor * 3;
    panel(sky, center, base + h / 2, 0.18, width, h);
    const count = major ? 5 : 9;
    const pitch = width / count;
    for (let i = 0; i < count; i++) {
      const x = center - width / 2 + (i + 0.5) * pitch;
      for (let j = 0; j < 3; j++) {
        const y = base + (j + 0.5) * floor;
        for (const side of [-1, 1]) {
          const a = side * Math.atan2(floor, pitch);
          box(white, x, y, 0.26, Math.hypot(pitch, floor) + 0.05, major ? 0.108 : 0.069, 0.1, a);
        }
      }
    }
    for (const edge of [-1, 1])
      box(white, center + (edge * width) / 2, base + h / 2, 0.32, 0.13, h, 0.18);
    if (!major)
      for (let n = 1; n <= 2; n++) box(green, center, base + n * floor, 0.36, width, 0.32, 0.3);
  }
  // Ground-floor shutters, rear openings and continuous upper wings.
  for (const [wx, z, w, d] of units) {
    const x = wx - portalX,
      cz = z - streetZ;
    box("#d5d9d9", x, base / 2, cz, w - 0.015, base, d - 0.1);
    box("#a6b5b8", x, (top + base) / 2, cz, w - 0.012, top - base, d - 0.15);
    const bays = Math.max(1, Math.round(w / 4));
    const step = w / bays;
    for (let j = 0; j < bays; j++) {
      const px = x - w / 2 + (j + 0.5) * step;
      box("#77828d", px, 1.79, 0, step - 0.26, 3.56, 0.11);
      box("#355464", px, 1.53, -d, step - 0.18, 2.9, 0.12);
      for (let k = 0; k < (overview ? 6 : 17); k++)
        box("#98a1ab", px, 0.22 + k * (overview ? 0.55 : 0.19), 0.07, step - 0.27, 0.046, 0.05);
      box("#d9dbd9", px + step / 2 - 0.08, 1.92, 0.23, 0.25, 3.84, 0.52);
      for (let i = 0; i < 3; i++) {
        const y = base + floor * (i + 0.5);
        box("#315674", px, y, -d, step - 0.22, 2.82, 0.14);
        box("#15573f", px, y - floor / 2, -d - 0.12, step, 0.35, 0.32);
        box(white, px, y, -d - 0.15, 0.12, 2.82, 0.12);
      }
    }
    box(roof.flat, x, top + 0.12, cz, w, 0.22, d + 0.08);
  }
  for (const s of [-1, 1]) {
    const start = 9.22,
      end = 28.5,
      span = end - start,
      x = (s * (start + end)) / 2;
    curtain(s * 39.23, 21.46, false);
    for (let level = 0; level < 3; level++) {
      const y = base + level * floor;
      box("#183b5d", x, y + floor / 2, 0.04, span, floor, 0.16);
      box(green, x, y + 0.08, 0.3, span, 0.39, 0.47);
      for (let i = 0; i < 8; i++) {
        const xx = s * (start + ((i + 0.5) * span) / 8);
        box("#25496c", xx, y + 1.82, 0.15, span / 8 - 0.13, 3.13, 0.12);
        for (let b = 0; b < 3; b++)
          box(white, s * (start + (i * span) / 8 + b * 0.165), y + 1.89, 0.53, 0.083, 3.24, 0.112);
      }
      for (let j = 0; j < 9; j++) box("#f1f5f6", x, y + 0.52 + 0.335 * j, 0.42, span, 0.103, 0.19);
    }
    box("#f5e2b6", s * 29, 1.98, 0.19, 42, 0.32, 0.34);
    box(green, s * 28.9, base, 0.27, 42, 0.36, 0.6);
    box(gold, s * 28.9, base - 0.26, 0.34, 42, 0.16, 0.58);
    box(green, s * 29, top - 0.04, 0.3, 42, 0.33, 0.7);
    box(s > 0 ? "#50595e" : roof.flat, s * 29, top + 0.21, -4.68, 42, 0.2, 10.23);
    box(green, s * 29, top + 0.36, 0.31, 42, 0.25, 0.21);
    if (s > 0) {
      box("#d5e1e4", 29, top + 0.49, -9.57, 42, 0.42, 0.21);
      // Flat service roof facing Magallanes, with panel seams and soft
      // variations in the concrete. Keep it deterministic on every load.
      const deck = paint(1024, 256, (c) => {
        c.fillStyle = "#555c60";
        c.fillRect(0, 0, 1024, 256);
        for (let i = 1; i <= 105; i++) {
          const x = 512 + Math.cos(2.73 * i) * 496;
          const y = 128 + Math.sin(14.5 * i) * 122;
          const r = 12 + ((i * 13) % 50);
          const g = c.createRadialGradient(x, y, 0, x, y, r);
          g.addColorStop(0, i % 3 ? "#29293442" : "#cfcbc940");
          g.addColorStop(1, "#71767a00");
          c.fillStyle = g;
          c.fillRect(x - r, y - r, r * 2, r * 2);
        }
        c.fillStyle = "#35363985";
        for (let x = 32; x < 1024; x += 105) c.fillRect(x, 0, 2, 256);
        c.fillRect(0, 125, 1024, 2);
      });
      const surface = new T.Mesh(
        new T.PlaneGeometry(41.7, 9.56),
        new T.MeshLambertMaterial({ map: deck }),
      );
      surface.rotation.x = -Math.PI / 2;
      surface.position.set(29, top + 0.34, -4.7);
      surface.receiveShadow = true;
      group.add(surface);
      continue;
    }
    for (let j = 0; j < 42; j++)
      box(roof.ridge, s * (j + 8.2), top + 0.329, -4.68, 0.06, 0.052, 9.8);
    for (let j = 0; j < 4; j++) {
      const x = s * (12.2 + j * 10.2);
      box("#657479", x, top + 0.48, -6.5, 1.9, 0.45, 1.4);
      box("#c7c6b9", x, top + 0.74, -6.5, 2, 0.1, 1.51);
    }
    box(trim, s * 29, top + 0.41, -9.57, 42, 0.32, 0.21);
  }
  // A short overhead span keeps the courtyard palms in open air.
  box("#18507f", 0, (base + top) / 2, -1.11, 2 * half, top - base, 2.46);
  box("#f7e7bb", 0, base - 0.06, -0.8, 2 * half, 0.18, 4.63);
  for (let i = 0; i < 8; i++) box("#406055", 0, base - 0.18, 1.18 - i * 0.56, 2 * half, 0.15, 0.12);
  for (let i = 0; i < 3; i++) {
    box("#316493", 0, base + floor * (i + 0.5), -2.36, 2 * half, 3.18, 0.07);
    box(green, 0, base + floor * i, -2.4, 2 * half, 0.26, 0.26);
  }
  curtain(0, 17.9, true);
  for (const s of [-1, 1]) {
    box(gold, s * (half + 1), top / 2, 0.38, 2, top, 0.7);
    box("#bb7212", s * (half + 0.045), 2.02, -1.14, 0.09, 4.04, 3.67);
    box(gold, s * 5.62, (base + top) / 2, 0.48, 0.69, top - base, 0.71);
    box(white, s * 5.62, (base + top) / 2, 0.852, 0.065, top - base, 0.04);
    if (s < 0) panel(seal, s * (half + 1), 2.06, 0.76, 1.85, 1.85);
    if (s > 0) panel(seal, s * (half - 0.018), 1.95, -0.93, 1.78, 1.78, (-s * Math.PI) / 2);
  }
  box(green, 0, top - 0.05, 0.37, 18.54, 0.37, 0.93);
  box(gold, 0, top - 0.32, 0.42, 18.44, 0.17, 0.94);
  box(roof.flat, 0, top + 0.19, -0.77, 18.65, 0.23, 3.62);
  box("#ea9012", 0, 4.41, 1.11, 18.85, 0.36, 2.57);
  box("#ffc339", 0, 4.59, 1.11, 18.96, 0.088, 2.62);
  box("#055438", 0, 3.93, 2, 16.6, 0.83, 0.92);
  const name = paint(2048, 128, (c) => {
    c.fillStyle = "#074932";
    c.fillRect(0, 0, 2048, 128);
    c.textBaseline = "middle";
    c.textAlign = "center";
    c.fillStyle = "#ffdc73";
    c.font = "bold 87px Arial";
    c.fillText("SURIGAO  DEL  NORTE  STATE  UNIVERSITY", 1024, 70, 1980);
  });
  panel(name, 0, 3.93, 2.47, 16.38, 0.82);
  const letters = paint(1024, 256, (c) => {
    c.font = "900 241px Arial";
    c.textAlign = "center";
    c.textBaseline = "middle";
    for (let i = 15; i >= 0; i--) {
      c.fillStyle = i === 0 ? "#ffffff" : "#284775";
      c.fillText("S N S U", 506 + i, 130 + i * 0.7, 960);
    }
  });
  const sign = new T.Mesh(
    new T.PlaneGeometry(7.95, 2),
    new T.MeshBasicMaterial({ map: letters, transparent: true, alphaTest: 0.1 }),
  );
  sign.position.set(0, 5.57, 1.13);
  group.add(sign);

  if (!overview) {
    // The road and planters are beyond the old walk boundary. Keep the gate clear.
    box("#c9c4b3", 0, -0.06, 2.26, 105, 0.15, 4.54);
    box("#edeada", 0, 0.01, 4.47, 105, 0.14, 0.27);
    for (let x = -50; x < 51; x += 1.8) box("#968f83", x, 0.028, 2.27, 0.019, 0.01, 4.4);
    box("#59616a", 0, -0.087, 12.68, 116, 0.12, 16.2);
    box("#d4cbbd", 0, -0.05, 32.8, 116, 0.18, 24.2);
    for (let i = -46; i <= 46; i += 1.85) box("#b4ae9f", i, 0.041, 32.8, 0.018, 0.005, 24.2);
    for (let z = 20.78; z < 45; z += 1.85) box("#b4ae9f", 0, 0.041, z, 102, 0.005, 0.02);
    for (let i = -50; i <= 50; i += 4.4) box("#f1de9d", i, -0.022, 12.87, 2.44, 0.008, 0.11);
    box("#fff9eb", 0, -0.02, 5.35, 110, 0.01, 0.128);
    for (let i = -4; i <= 4; i++) box("#e5e5de", i * 0.76, -0.013, 7.59, 0.39, 0.02, 3.46);
    for (const s of [-1, 1]) {
      for (const [px, z] of [
        [6.58, 2],
        [10.9, 2.7],
        [16.2, 2.2],
        [19.5, 2.8],
        [23, 2.6],
        [29, 2.8],
      ]) {
        if (s < 0 && px === 10.9) continue;
        const x = s * px;
        add("pot", "#b05c39", x, 0.478, z, 1.17, 0.94, 1.17);
        add("cylinder", "#ce7446", x, 0.88, z, 1.33, 0.18, 1.33);
        add("cylinder", "#5b472b", x, 0.975, z, 1.13, 0.04, 1.13);
        for (let j = 0; j < 19; j++) {
          const a = j * 2.4;
          add(
            "leaf",
            ["#35782d", "#78a240", "#528b37", "#93b935"][j % 4],
            x + 0.39 * Math.cos(a),
            1.33 + 0.29 * Math.sin(j * 4),
            z - 0.39 * Math.sin(a),
            1.36,
            0.24,
            0.39,
            0.58 + 0.48 * Math.sin(j * 4),
            0.04,
            a,
          );
        }
      }
      for (const dx of [13.5, 25, 36.5]) {
        const px = s * dx;
        for (let i = 0; i < 18; i++) {
          const w = 0.74 - i * 0.021;
          add(
            "cylinder",
            i % 3 ? "#8c7352" : "#75604b",
            px + 0.15 * Math.sin(i * 0.2),
            0.28 + 0.537 * i,
            3.68,
            w,
            0.56,
            w,
          );
        }
        for (let i = 0; i < 14; i++) {
          const a = i * 2.4;
          for (let j = 0; j < 8; j++) {
            const r = 0.32 + j * 0.435;
            const y = 9.47 + Math.sin(r * 0.8) * 1.06 + Math.cos(i * 4) * 0.37 * r;
            add(
              "leaf",
              ["#367537", "#55992e", "#599344"][i % 3],
              px + r * Math.cos(a),
              y,
              3.68 - r * Math.sin(a),
              1.33,
              0.24,
              1.06 - j * 0.092,
              0.71 * Math.cos(r * 0.8) + Math.cos(i * 4) * 0.29,
              0,
              a,
            );
          }
        }
      }
    }
    // Small red campus tricycle beside the shutters in the reference.
    const tx = -10.84,
      tz = 2.24;
    const red = "#c33220",
      iron = "#23313b",
      tire = "#19242a";
    box(iron, tx, 0.52, tz, 2.94, 0.19, 1.42);
    box(red, tx - 0.22, 0.86, tz, 2.52, 0.65, 1.5);
    box("#831e16", tx - 0.22, 0.69, tz + 0.76, 2.46, 0.08, 0.046);
    box(red, tx + 1.25, 1.1, tz, 0.31, 0.56, 0.74);
    for (const side of [-1, 1]) {
      box(iron, tx - 0.43, 1.31, tz + 0.52 * side, 1.82, 0.24, 0.29);
      for (let i = 0; i < 4; i++)
        box(iron, tx - 1.42 + i * 0.83, 1.56, tz + 0.71 * side, 0.075, 1.14, 0.065);
      add("wheel", tire, tx - 1, 0.419, tz + 0.753 * side, 1, 1, 1);
      add(
        "cylinder",
        "#b4babd",
        tx - 1,
        0.419,
        tz + 0.764 * side,
        0.414,
        0.145,
        0.414,
        0,
        Math.PI / 2,
      );
      box(iron, tx + 1.28, 0.84, tz + 0.146 * side, 0.065, 0.99, 0.09, 0.21);
    }
    box(iron, tx - 0.14, 2.07, tz, 3.11, 0.161, 1.71);
    box(red, tx - 0.14, 2.167, tz, 3.17, 0.074, 1.77);
    box("#f6dba5", tx + 1.459, 1.21, tz, 0.115, 0.263, 0.325);
    add("wheel", tire, tx + 1.38, 0.419, tz, 1, 1, 1);
    add("cylinder", "#bdc2bd", tx + 1.38, 0.419, tz, 0.42, 0.132, 0.42, 0, Math.PI / 2);
  }
  const mat = new T.MeshLambertMaterial();
  for (const [kind, items] of batches) {
    const mesh = new T.InstancedMesh(shapes[kind], mat, items.length);
    for (const [i, { m, c }] of items.entries()) {
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, c);
    }
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}
