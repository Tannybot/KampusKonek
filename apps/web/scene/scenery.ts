import * as T from "three";
import layout from "@world/layout.json";

import { palms, trees, benches, posts } from "./obstacles";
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
function randomStream() {
  let seed = 15921;
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}
export function makeCampus(low: boolean) {
  const world = new T.Group(),
    rand = randomStream();
  // One instanced draw per primitive, with per-instance transforms and colors.
  const primitives = {
    box: new T.BoxGeometry(),
    ball: new T.DodecahedronGeometry(1, 0),
    rock: new T.IcosahedronGeometry(1, 0),
    crown: new T.IcosahedronGeometry(1, 1),
    pole: new T.CylinderGeometry(0.5, 0.5, 1, 9),
    roof: new T.CylinderGeometry(0.26, 0.708, 1, 4, 1, false, Math.PI / 4),
    leaf: new T.OctahedronGeometry(1),
    tuft: new T.ConeGeometry(0.5, 1, 4),
    shade: new T.PlaneGeometry(),
    cloud: new T.IcosahedronGeometry(1, low ? 1 : 2),
  };
  type Shape = keyof typeof primitives;
  const batches = new Map<Shape, { colors: T.Color[]; matrices: T.Matrix4[] }>();
  const temp = new T.Object3D(),
    basis = new T.Object3D();
  const frame = (x = 0, y = 0, z = 0, a = 0) => {
    basis.position.set(x, y, z);
    basis.rotation.y = a;
    basis.updateMatrix();
  };
  frame();
  function add(
    k: Shape,
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    if (!batches.has(k)) batches.set(k, { matrices: [], colors: [] });
    const batch = batches.get(k)!;
    temp.position.set(x, y, z);
    temp.scale.set(w, h, d);
    temp.rotation.set(rx, ry, rz, "YXZ");
    temp.updateMatrix();
    batch.matrices.push(temp.matrix.clone().premultiply(basis.matrix));
    batch.colors.push(new T.Color(c));
  }
  const box = (c: string, x: number, y: number, z: number, w: number, h: number, d: number) =>
    add("box", c, x, y, z, w, h, d);
  const pole = (c: string, x: number, y: number, z: number, w: number, h: number) =>
    add("pole", c, x, y, z, w, h, w);
  const shade = (x: number, z: number, w: number, d: number) =>
    add("shade", "#203444", x, 0.045, z, w, d, 1, -Math.PI / 2);
  const pick = (cs: string[]) => cs[Math.floor(rand() * cs.length)];
  function sign(texture: T.Texture, x: number, y: number, z: number, w: number, h: number) {
    const m = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map: texture, transparent: true, side: T.DoubleSide }),
    );
    m.position.set(x, y, z);
    m.applyMatrix4(basis.matrix);
    const signLOD = new T.LOD();
    signLOD.position.copy(m.position);
    m.position.set(0, 0, 0);
    signLOD.addLevel(m, 0).addLevel(new T.Group(), low ? 26 : 45, 0.1);
    world.add(signLOD);
  }
  const pave = paint(1024, 1024, (ctx) => {
    ctx.fillStyle = "#b8ac9b";
    ctx.fillRect(0, 0, 1024, 1024);
    for (let j = 0; j < 8; j++)
      for (let i = -1; i < 8; i++) {
        const x = i * 128 + (j % 2) * 64,
          y = j * 128;
        ctx.fillStyle = pick(["#e4d6bf", "#ecdbc5", "#e1d2bd", "#ebdac3", "#e2d3bb", "#e8d8c0"]);
        ctx.fillRect(x + 1, y + 1, 126, 126);
        ctx.fillStyle = "#fff6df88";
        ctx.fillRect(x + 1, y + 1, 126, 2);
        ctx.fillRect(x + 1, y + 1, 2, 126);
        for (let n = 0; n < 260; n++) {
          ctx.fillStyle = rand() > 0.55 ? "#73655e14" : "#fff7e42b";
          ctx.fillRect(x + rand() * 127, y + rand() * 127, rand() * 4, rand() * 2);
        }
      }
  });
  pave.wrapS = pave.wrapT = T.RepeatWrapping;
  const stone = new T.MeshLambertMaterial({ map: pave });
  function path(x: number, z: number, w: number, d: number, y = 0) {
    const geo = new T.PlaneGeometry(w, d),
      uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / 6, (uv.getY(i) * d) / 6);
    const m = new T.Mesh(geo, stone);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.02 + y, z);
    m.receiveShadow = true;
    world.add(m);
  }
  const gold = "#f0b835",
    cream = "#fff9e6",
    green = "#087157",
    dark = "#135043";
  box("#8abe52", 0, -0.19, 0, 285, 0.31, 330);
  layout.paths.forEach(([x, z, w, d], i) => path(x, z, w, d, i * 0.00048));
  const [top, end] = layout.street;
  const angle = Math.atan2(end[0] - top[0], end[1] - top[1]);
  frame((top[0] + end[0]) / 2, 0, (top[1] + end[1]) / 2, angle);
  const len = Math.hypot(end[0] - top[0], end[1] - top[1]);
  box("#797e82", 4.3, 0, 0, 7.8, 0.025, len + 25);
  for (let i = -len / 2; i < len / 2; i += 5) box(cream, 4.3, 0.02, i, 0.09, 0.012, 2.35);
  for (const [a, b] of [
    [-len / 2, 11],
    [20, len / 2],
  ]) {
    box(cream, 0.16, 0.28, (a + b) / 2, 0.25, 0.63, b - a);
    for (let i = a; i < b; i += 0.48) box(dark, 0.16, 1, i, 0.045, 1.3, 0.045);
    box(green, 0.16, 1.57, (a + b) / 2, 0.09, 0.11, b - a);
  }
  frame();
  for (const [i, [x, z, w, d]] of layout.parking.entries()) {
    box("#929592", x, 0.017, z, w, 0.053, d);
    for (let j = 0; j <= (i ? 7 : 12); j++)
      box(
        "#fff8dc",
        i ? x : x - w / 2 + (j * w) / 12,
        0.05,
        i ? z - d / 2 + (j * d) / 7 : z,
        i ? w : 0.065,
        0.01,
        i ? 0.065 : d,
      );
    if (!i) box("#fff6bd", x, 0.049, z, w, 0.01, 0.115);
  }
  for (const s of [-1, 1]) {
    const x = 3.85 * s;
    box(cream, x, 0.055, 69.8, 0.22, 0.145, 11.53);
    box("#ae6147", x - s * 0.24, 0.042, 69.8, 0.255, 0.03, 11.53);
    box("#ffd47f", x - s * 0.44, 0.043, 69.8, 0.074, 0.03, 11.53);
    for (let j = 0; j < 31; j++)
      box("#f4ccad", x - 0.24 * s, 0.058, 64.18 + j * 0.37, 0.259, 0.008, 0.017);
    for (let i = 0; i < 7; i++) box("#aca692", s * 5.6, 0.041, 53.4 + i * 0.31, 3.22, 0.008, 0.055);
  }
  const wordmark = paint(1024, 320, (ctx) => {
    ctx.textAlign = "center";
    ctx.font = "1000 282px Arial";
    ctx.fillStyle = "#ffcf38";
    ctx.shadowColor = "#734719";
    ctx.shadowOffsetY = 9;
    ctx.shadowBlur = 3;
    ctx.fillText("S N S U", 512, 255, 970);
  });
  const labels = new Map<string, T.Texture>();
  function lettering(label: string) {
    if (!labels.has(label))
      labels.set(
        label,
        paint(768, 112, (ctx) => {
          ctx.font = "bold 74px Arial";
          ctx.textAlign = "center";
          ctx.fillStyle = "#fffbde";
          ctx.fillText(label.toUpperCase(), 384, 82, 726);
        }),
      );
    return labels.get(label)!;
  }
  for (const b of layout.buildings) {
    const [x, z, bw, bd] = b.rect;
    frame(x, 0, z, (b.face * Math.PI) / 2);
    const side = Math.abs(b.face) === 1,
      w = side ? bd : bw,
      d = side ? bw : bd,
      f = d / 2;
    const student = b.kind === "student",
      large = student || b.kind === "library" || b.kind === "office";
    const shop = b.kind === "space",
      service = b.kind === "utility",
      lab = b.kind === "lab";
    const trim =
      b.kind === "blue" ? "#178cc3" : b.kind === "clinic" ? "#087f75" : lab ? "#11675e" : green;
    const H = 3.26 * b.floors;
    if (b.kind === "cross") {
      // Keep the crossed box solid, with an illustrative welcome sign.
      box("#dfdbc4", 0, 0.43, 0, w, 0.85, d);
      box(dark, 0, 0.88, 0, w + 0.06, 0.12, d + 0.08);
      box(trim, 0, 2.22, 0.1, w - 0.22, 2.87, 1.13);
      box(gold, 0, 3.69, 0.1, w - 0.16, 0.09, 1.2);
      sign(wordmark, 0, 2.72, 0.69, w - 1.2, 1.94);
      box(dark, 0, 0.53, f, 6.35, 0.52, 0.06);
      sign(lettering("←  Student Center  →"), 0, 0.53, f + 0.04, 6.2, 0.52);
      for (let i = 0; i < 43; i++) {
        const xx = (rand() - 0.5) * (w - 0.5),
          zz = rand() * 1.07 + 1.13;
        add("ball", pick(["#3b9040", "#61a83a", "#76b046"]), xx, 1.07, zz, 0.43, 0.36, 0.43, 0, i);
        add("rock", pick(["#ffae30", "#fff8b8", "#f36952"]), xx, 1.44, zz, 0.11, 0.1, 0.12);
      }
      continue;
    }
    const base = b.kind === "clinic" ? "#fffdf5" : shop ? "#ffeecf" : lab ? "#e7e9dc" : "#fff5de";
    box(base, 0, H / 2, 0, w - 0.09, H, d - 0.09);
    box("#b5b3a4", 0, 0.14, 0, w, 0.28, d);
    box(trim, 0, 0.38, 0, w + 0.01, 0.24, d + 0.01);
    const depth = large ? 0.64 : 0.27;
    const canopy = shop ? "#437d65" : trim;
    for (const dir of [-1, 1]) {
      if (dir === -1 && !large && b.floors === 1) continue;
      const bays = Math.max(1, Math.round(w / (shop ? 3.1 : 2.65)));
      for (let level = 0; level < b.floors; level++) {
        const h = level * 3.26;
        for (let i = 0; i < bays; i++) {
          const u = w / bays,
            px = -w / 2 + u * (i + 0.5),
            win = u - 0.4;
          const door = !level && dir === 1 && i === Math.floor(bays / 2);
          if (shop || b.kind === "garage") {
            box("#426d72", px, 1.41, dir * f, win, 2.38, 0.13);
            for (let n = 0; n < 5; n++)
              box("#6e9797", px, 0.5 + n * 0.41, dir * (f + 0.076), win, 0.043, 0.035);
          } else {
            box("#264f5b", px, h + (door ? 1.31 : 1.69), dir * f, win, door ? 2.54 : 1.79, 0.09);
            box(
              door ? "#396d76" : pick(["#5696a6", "#508999", "#649eae", "#74a8b0"]),
              px,
              h + (door ? 1.35 : 1.74),
              dir * (f + 0.059),
              win - 0.14,
              door ? 2.38 : 1.56,
              0.06,
            );
            box(
              cream,
              px,
              h + (door ? 1.35 : 1.74),
              dir * (f + 0.105),
              0.056,
              door ? 2.4 : 1.6,
              0.05,
            );
            box("#2f6470", px, h + 2.19, dir * (f + 0.104), win - 0.14, 0.06, 0.06);
            if (door)
              for (const s of [-1, 1]) box(gold, px + s * 0.12, 1.22, f + 0.132, 0.036, 0.5, 0.055);
          }
        }
        box(cream, 0, h + 3.15, dir * f, w + 0.02, 0.22, 2 * depth);
        if (level > 0 && large) {
          box(trim, 0, h + 0.5, dir * (f + 0.2), w, 0.34, 0.24);
          box(dark, 0, h + 0.86, dir * (f + 0.29), w, 0.075, 0.07);
          for (let j = -w / 2; j < w / 2; j += 0.64)
            box(trim, j, h + 0.7, dir * (f + 0.29), 0.044, 0.36, 0.044);
        }
        if (large)
          for (let j = -d / 2 + 1.23; j < d / 2; j += 2.45) {
            box("#49808d", dir * (w / 2), h + 1.62, j, 0.09, 1.68, 1.98);
            box(cream, dir * (w / 2 + 0.06), h + 1.62, j, 0.046, 1.68, 0.065);
          }
      }
      if (large)
        for (let j = 0; j <= bays; j++) {
          const px = -w / 2 + 0.13 + ((w - 0.26) * j) / bays;
          box(cream, px, H / 2, dir * (f + 0.1), 0.27, H, 0.27);
          box(trim, px, 0.55, dir * (f + 0.13), 0.3, 1.1, 0.29);
        }
    }
    box(canopy, 0, H + 0.12, 0, w + 0.22, 0.27, d + 0.35);
    box(gold, 0, H + 0.28, 0, w + 0.23, 0.067, d + 0.36);
    if (!service && !shop)
      add(
        "roof",
        large ? "#1b7f61" : "#449270",
        0,
        H + 0.32 + (large ? 0.55 : 0.27),
        0,
        w + 0.34,
        large ? 1.1 : 0.54,
        d + 0.48,
      );
    if (b.label && !shop) {
      const board = Math.min(w - 0.15, Math.max(3.5, b.label.length * (student ? 0.56 : 0.39)));
      const height = student ? 1.02 : 0.7;
      box(dark, 0, 2.85, f + 0.32, board, height, 0.42);
      box(gold, 0, 2.85 + height / 2, f + 0.34, board + 0.05, 0.06, 0.45);
      sign(lettering(b.label), 0, 2.85, f + 0.545, board - 0.07, height - 0.09);
      if (large) {
        box(trim, 0, 3.48, f + 0.22, board + 0.08, 0.21, 1.31);
        box(cream, 0, 3.62, f + 0.24, board + 0.11, 0.08, 1.36);
        for (const s of [-1, 1]) {
          for (let j = 0; j < 4; j++)
            box("#c58343", s * (w / 2 - 0.32 - j * 0.22), H * 0.67, f + 0.2, 0.13, H * 0.65, 0.23);
          box(gold, s * (w / 2 - 1.24), H * 0.64, f + 0.19, 0.075, H * 0.7, 0.19);
        }
      }
    }
    if (b.kind === "clinic") {
      box("#d64039", 0, 3.96, 0, 0.36, 1.4, 0.15);
      box("#d64039", 0, 3.96, 0, 1.32, 0.15, 0.15);
    }
    if (!shop && !service) shade(0, f, w + 1, 1.5);
  }
  frame(43.3, 0, 11.25, -Math.PI / 2);
  for (const s of [-1, 1]) box(green, s * 3.64, 2, 0, 0.46, 4, 0.46);
  box(dark, 0, 4.1, 0, 7.84, 0.95, 0.6);
  box(gold, 0, 4.62, 0, 8, 0.09, 0.7);
  sign(lettering("EXIT GATE 2"), 0, 4.1, 0.313, 6.9, 0.8);
  frame();
  const banner = paint(256, 512, (ctx) => {
    ctx.fillStyle = "#fcce47";
    ctx.beginPath();
    ctx.moveTo(0, 512);
    ctx.lineTo(256, 390);
    ctx.lineTo(256, 512);
    ctx.fill();
    ctx.fillStyle = "#faf7cd";
    ctx.font = "900 66px Arial";
    ctx.textAlign = "center";
    for (let i = 0; i < 4; i++) ctx.fillText("SNSU"[i], 128, 137 + 78 * i);
    ctx.strokeStyle = "#ffda50";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(128, 48, 22, 0, Math.PI * 2);
    ctx.stroke();
  });
  for (const [x, z] of posts) {
    const s = Math.sign(x),
      c = "#23464a";
    pole(c, x, 2.16, z, 0.083, 4.32);
    pole(c, x, 0.32, z, 0.18, 0.64);
    pole(c, x, 0.1, z, 0.32, 0.2);
    pole(gold, x, 0.62, z, 0.19, 0.055);
    pole(c, x, 4.24, z, 0.43, 0.11);
    pole("#fff8ce", x, 4.48, z, 0.34, 0.44);
    add("tuft", c, x, 4.8, z, 0.69, 0.28, 0.69, 0, 0.75);
    pole(c, x, 4.98, z, 0.07, 0.22);
    for (const dx of [-0.15, 0.15]) pole(c, x + dx, 4.48, z, 0.032, 0.46);
    if (z > 60 || z < 10) {
      box(c, x + s * 0.48, 3.99, z, 1.05, 0.055, 0.055);
      box(green, x + s * 0.49, 3.06, z, 0.79, 1.78, 0.035);
      sign(banner, x + s * 0.49, 3.06, z + 0.02, 0.79, 1.78);
    }
    shade(x, z, 1.12, 0.95);
  }
  for (const [x, z] of benches) {
    const s = Math.sign(x);
    for (let i = 0; i < 4; i++) box("#ae5830", x + 0.145 * (i - 1.5), 0.5, z, 0.13, 0.095, 2.18);
    for (let i = 0; i < 3; i++)
      box("#be6835", x + s * 0.31, 0.71 + i * 0.162, z, 0.09, 0.145, 2.18);
    for (const t of [-0.84, 0.84]) {
      for (const r of [-0.19, 0.25]) box("#273f40", x + s * r, 0.24, z + t, 0.085, 0.48, 0.115);
      box("#273f40", x + s * 0.34, 0.72, z + t, 0.08, 0.78, 0.109);
      box("#273f40", x, 0.43, z + t, 0.66, 0.1, 0.11);
    }
    shade(x, z, 1.86, 3.63);
  }
  function palm(x: number, z: number, h: number) {
    const bend = (rand() - 0.5) * 0.92;
    for (let i = 0; i < 13; i++) {
      const f = i / 13;
      add(
        "pole",
        i % 2 ? "#a97a4a" : "#c39360",
        x + bend * f,
        ((i + 0.5) * h) / 13,
        z,
        0.42 - f * 0.19,
        h / 12,
        0.42 - f * 0.19,
        0,
        0,
        -bend / h,
      );
    }
    x += bend;
    for (let k = 0; k < 14; k++) {
      const a = k * 2.4,
        dx = Math.sin(a),
        dz = Math.cos(a),
        len = 2.25 + rand() * 1.35,
        rise = (k % 3) * 0.68 + 0.25;
      const col = pick(["#267244", "#36934a", "#498e34", "#74b73a", "#41934a"]);
      for (let i = 0; i < 6; i++) {
        const t = (i + 0.5) / 6,
          y = rise * t + 3 * t * (1 - t) - 1.48 * t * t;
        const slope = (rise + 3 - 8.96 * t) / len;
        add(
          "leaf",
          col,
          x + dx * len * t,
          h + y,
          z + dz * len * t,
          0.51 * (1.15 - t * 0.72),
          0.13,
          (len / 5) * Math.hypot(1, slope),
          -Math.atan(slope),
          a,
          0.16,
        );
        if (!low)
          for (const side of [-1, 1]) {
            add(
              "leaf",
              col,
              x + dx * len * t + side * 0.3 * dz,
              h + y - 0.12,
              z + dz * len * t - side * 0.3 * dx,
              0.085,
              0.053,
              0.46 * (1.4 - 0.8 * t),
              0.42,
              a + side * 0.96,
            );
          }
      }
    }
    for (let i = 0; i < 6; i++)
      add(
        "ball",
        "#998038",
        x + Math.cos(i) * 0.29,
        h - 0.22,
        z + Math.sin(i) * 0.29,
        0.18,
        0.23,
        0.18,
      );
    shade(x - bend, z, 2, 1.9);
  }
  for (const [x, z] of palms) palm(x, z, 4.35 + rand() * 1.85);
  const leafy = ["#34884c", "#358747", "#519d39", "#75ad37", "#90c641", "#b2d648"];
  function tree(x: number, z: number, h: number, flame = false, far = false) {
    const palette = flame
      ? ["#b54a25", "#cc4923", "#e96326", "#f67d27", "#ffac39", "#ffbf49"]
      : leafy;
    const r = h * (far ? 0.5 : 0.36);
    pole("#77503a", x, h * 0.34, z, h * 0.062, h * 0.67);
    for (let i = 0; i < 6; i++) {
      const a = i * 2.4,
        dx = Math.cos(a),
        dz = Math.sin(a);
      add(
        "pole",
        "#735039",
        x + dx * r * 0.31,
        h * 0.53,
        z + dz * r * 0.31,
        h * 0.032,
        h * 0.46,
        h * 0.032,
        0,
        -a,
        -0.82,
      );
      const px = x + dx * r * 0.62,
        pz = z + dz * r * 0.62,
        y = h * (0.66 + rand() * 0.26);
      add("crown", palette[i % 3], px, y, pz, r * 0.67, r * 0.5, r * 0.66, 0.24, a);
      if (!far)
        for (let j = 0; j < (low ? 6 : 18); j++) {
          const off = rand() * 0.95 - 0.47,
            sz = (0.17 + rand() * 0.24) * r;
          add(
            "ball",
            palette[Math.floor((off + 0.47) * 6.3)],
            px + (rand() - 0.5) * r,
            y + off * r,
            pz + (rand() - 0.5) * r,
            sz,
            sz * 0.85,
            sz,
            off,
            j,
          );
        }
    }
    add("crown", palette[4], x, h * 0.95, z, r * 0.81, r * 0.54, r * 0.8);
    shade(x, z, r * 2.2, r * 1.8);
  }
  trees.forEach(([x, z], i) =>
    tree(x, z, 4.9 + rand() * 1.1, i === 1 || i === 7 || i === 10 || i === 4),
  );
  for (let i = 0; i < 54; i++) {
    const a = i * 2.4;
    tree(Math.cos(a) * 86, Math.sin(a) * 113, 8 + rand() * 8, false, true);
    add(
      "crown",
      pick(["#579a80", "#42868a", "#6a9981"]),
      Math.cos(a) * 120,
      -5,
      Math.sin(a) * 140,
      24,
      12 + rand() * 18,
      26,
      0,
      a,
    );
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 48; j++) {
      const z = 64.1 + j * 0.24,
        x = s * (5.56 + rand() * 0.46);
      const sz = 0.37 + rand() * 0.31;
      add("ball", pick(leafy.slice(0, 5)), x, 0.29, z, sz, sz * 0.94, sz, 0.2, z);
      shade(x, z, 2, 2);
      if (z > 68.7 && z < 72.1) continue;
      for (let k = 0; k < 5; k++) {
        const fx = s * (4.09 + rand() * 1.13),
          fy = 0.2 + rand() * 0.4,
          fz = z + rand() * 0.26;
        add(
          "leaf",
          pick(leafy),
          fx,
          fy * 0.52,
          fz,
          0.093,
          fy * 0.84,
          0.085,
          0.45,
          rand() * 6,
          0.73,
        );
        if (k < 3)
          add(
            "rock",
            pick(["#ff754b", "#ffe258", "#fff9da", "#fb5773", "#ffac34"]),
            fx,
            fy,
            fz,
            0.1,
            0.085,
            0.105,
            0,
            j,
          );
      }
    }
  }
  // Stylized banks of sunlit cumulus with a continuous sky gradient.
  for (let i = 0; i < 34; i++) {
    const a = i * 2.4,
      r = 121 + rand() * 25,
      h = 9 + rand() * 24;
    for (let j = 0; j < 9; j++) {
      const k = rand() * 6 + 1;
      add(
        "cloud",
        "#fffefa",
        Math.cos(a) * r + (rand() - 0.5) * 21,
        h + k * 0.38,
        Math.sin(a) * r + (rand() - 0.5) * 14,
        k * 1.75,
        k * 0.85,
        k * 1.25,
      );
    }
  }
  // A high cloud bank beyond the frontage, visible from the entry path.
  for (const [x, y, r] of [
    [-23, 17, 6],
    [-17, 20, 7],
    [-9, 15, 4],
    [15, 14, 6],
    [24, 18, 9],
    [33, 13, 7],
  ]) {
    add("cloud", "#fffdf8", x, y, 2, r * 1.7, r * 0.75, r);
  }
  const sky = new T.Mesh(
    new T.SphereGeometry(235, 32, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        "varying float altitude;void main(){altitude=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying float altitude;
      void main(){
        vec3 c=mix(vec3(.89,.96,.98),vec3(.085,.48,.975),smoothstep(-.12,.33,altitude));
        c=mix(c,vec3(.032,.24,.74),smoothstep(.25,.78,altitude));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
    }),
  );
  sky.renderOrder = -10;
  world.add(sky);
  const ao = paint(96, 96, (ctx) => {
    const g = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
    g.addColorStop(0, "#ffffffae");
    g.addColorStop(0.52, "#ffffff42");
    g.addColorStop(1, "#ffffff00");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 96, 96);
  });
  const lambert = new T.MeshLambertMaterial();
  for (const [kind, { colors, matrices }] of batches) {
    const isShade = kind === "shade",
      isCloud = kind === "cloud";
    const material = isShade
      ? new T.MeshBasicMaterial({ map: ao, transparent: true, depthWrite: false })
      : isCloud
        ? new T.MeshLambertMaterial({ emissive: "#9abbca", fog: false })
        : lambert;
    // Tile small ornamental geometry. The lower detail level keeps the
    // building shells and tree crowns, dropping trim, leaves and flowers.
    const tiles = new Map<string, number[]>();
    const scale = new T.Vector3();
    matrices.forEach((m, i) => {
      scale.setFromMatrixScale(m);
      const detail =
        kind === "leaf" ||
        kind === "ball" ||
        kind === "rock" ||
        (kind === "box" &&
          Math.min(scale.x * scale.y, scale.x * scale.z, scale.y * scale.z) < 0.015 &&
          Math.max(scale.x, scale.y, scale.z) < 3);
      const tile = detail
        ? [Math.round(m.elements[12] / 24), Math.round(m.elements[14] / 24)].join(",")
        : "base";
      if (!tiles.has(tile)) tiles.set(tile, []);
      tiles.get(tile)!.push(i);
    });
    for (const [tile, indices] of tiles) {
      const mesh = new T.InstancedMesh(primitives[kind], material, indices.length);
      indices.forEach((i, j) => {
        mesh.setMatrixAt(j, matrices[i]);
        mesh.setColorAt(j, colors[i]);
      });
      mesh.castShadow = mesh.receiveShadow = !isShade && !isCloud;
      mesh.name = kind;
      if (tile === "base") world.add(mesh);
      else {
        const [x, z] = tile.split(",").map(Number);
        const lod = new T.LOD();
        lod.position.set(x * 24, 0, z * 24);
        mesh.position.copy(lod.position).negate();
        lod.addLevel(mesh, 0).addLevel(new T.Group(), low ? 32 : 52, 0.12);
        world.add(lod);
      }
    }
  }
  return world;
}
export function disposeTree(root: T.Object3D) {
  const resources = new Set<T.BufferGeometry | T.Material | T.Texture | T.InstancedMesh>();
  root.traverse((o) => {
    if (o instanceof T.Mesh) {
      resources.add(o.geometry);
      resources.add(o.material);
      if (o.material.map) resources.add(o.material.map);
      if (o instanceof T.InstancedMesh) resources.add(o);
    }
  });
  resources.forEach((r) => r.dispose());
}
