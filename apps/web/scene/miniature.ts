import * as T from "three";
import layout from "@world/layout.json";
import { paint, roof } from "./materials";
import { entrance } from "./entrance";
import { isEastWing, isFront } from "@world/site";
import { campusEdge } from "./perimeter";
import { site } from "./site";

export const roofHeight = (b: (typeof layout.buildings)[number]) =>
  b.kind === "cross" ? 2.5 : b.floors * 2.72 + Math.min(2.1, Math.min(b.rect[2], b.rect[3]) * 0.21);
const grass = ["#498343", "#639052", "#42825b", "#588641", "#759a46", "#347958", "#90a84b"];
const angle = site.exit.angle;
const roadX = site.streetX;
export function miniature(low: boolean, seal: T.Texture) {
  let seed = 7334;
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const choose = (colors: string[]) => colors[Math.floor(rand() * colors.length)];
  const world = new T.Group();
  const batches = {
    box: new T.BoxGeometry(),
    tree: new T.IcosahedronGeometry(0.5, low ? 0 : 1),
    bush: new T.DodecahedronGeometry(0.5),
    frond: new T.OctahedronGeometry(0.5),
  };
  type Shape = keyof typeof batches;
  const instances = new Map<Shape, { matrix: T.Matrix4; color: T.Color }[]>();
  const instance = new T.Object3D();
  function add(
    kind: Shape,
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    turn = 0,
    tilt = 0,
  ) {
    instance.position.set(x, y, z);
    instance.rotation.set(0, turn, tilt, "YXZ");
    instance.scale.set(w, h, d);
    instance.updateMatrix();
    if (!instances.has(kind)) instances.set(kind, []);
    instances.get(kind)!.push({ matrix: instance.matrix.clone(), color: new T.Color(color) });
  }
  const box = (
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    a = 0,
  ) => add("box", c, x, y, z, w, h, d, a);
  const trees: { x: number; z: number; r: number }[] = [];
  function tree(x: number, z: number, s: number, palm = false) {
    const y = s * (0.83 + rand() * 0.27);
    trees.push({ x, z, r: s * 0.5 });
    box("#765239", x, y * 0.46, z, s * 0.078, y * 0.92, s * 0.078);
    if (palm) {
      for (let i = 0; i < 10; i++) {
        const a = i * 2.4;
        add(
          "frond",
          choose(grass),
          x + s * 0.223 * Math.cos(a),
          y + 0.15,
          z - s * 0.223 * Math.sin(a),
          s * 0.67,
          0.45,
          s * 0.16,
          a,
          0.29 - rand() * 0.7,
        );
      }
      return;
    }
    const c = choose(grass);
    add("tree", c, x, y * 0.82, z, s * 0.91, s * 0.91, s * 0.96, rand() * 3);
    for (let i = 0; i < 4; i++) {
      let a = i * 1.57 + rand();
      add(
        "bush",
        i === 3 ? choose(grass) : c,
        x + s * 0.237 * Math.cos(a),
        y * (0.79 + rand() * 0.28),
        z + s * 0.237 * Math.sin(a),
        s * 0.67,
        s * 0.69,
        s * 0.71,
        a,
      );
    }
  }
  for (const p of layout.props.palms.points) tree(p[0], p[1], 3.8, true);
  for (const p of layout.props.trees.points) tree(p[0], p[1], 4.2 + rand() * 1.5);
  // Trees outside the boundary frame the traced plan without adding facilities.
  for (let i = 0; i < 470; i++) {
    let x = rand() * 202 - 101,
      z = rand() * 224 - 112;
    if (
      (x > -52 && x < roadX(z) + 10 && z < 78 && z > -77) ||
      Math.abs(x - roadX(z) - 4) < 6 ||
      Math.abs(z - 82) < 5 ||
      Math.abs(x + 60) < 4
    )
      continue;
    if (Math.abs(x) > 74 && rand() < 0.44) continue;
    tree(x, z, 1.8 + rand() * 3.4);
  }
  for (let z = -74; z < 66; z += 3.6 + rand() * 2.9) {
    if (Math.abs(z - site.exit.z) > 6 && z < site.east.north)
      tree(roadX(z) - 0.58, z, 1.8 + rand() * 1.1, rand() < 0.48);
    tree(roadX(z) + 10 + rand(), z + 1, 2.5 + rand() * 1.4);
    tree(-52 - rand() * 1.8, z, 2.5 + rand() * 2.8);
  }
  for (let x = -49; x < 48; x += 4 + rand() * 2) {
    if (Math.abs(x) > 8) tree(x, 76, 2.6 + rand() * 1.3, true);
    tree(x, -77 - rand() * 2, 3 + rand() * 2.1);
  }
  for (const [x, z] of [
    [-22, 12],
    [-22, 18],
    [-22, 23],
    [19, 13],
    [19, 23],
    [19, 28],
    [-14, 11],
    [-8, 11],
    [0, 11],
    [7, 11],
    [22, 10],
    [-28, -20],
    [-32, -24],
    [-24, -19],
    [-21, -23],
    [-15, -20],
    [-29, -3],
    [-36, 1],
    [29, -3],
    [12, -3],
    [32, 28],
    [33, 22],
    [34, 16],
    [-30, 6],
    [8, 61],
    [-8, 61],
  ]) {
    tree(x, z, 2.5 + rand() * 1.5, rand() > 0.56);
  }
  const size = low ? 2048 : 3072;
  const terrain = paint(size, size, (c) => {
    const unit = size / 312;
    c.translate(size / 2, size / 2);
    c.scale(unit, unit);
    const rect = (x: number, z: number, w: number, d: number, color: string) => {
      c.fillStyle = color;
      c.fillRect(x - w / 2, z - d / 2, w, d);
    };
    const ring = () => {
      c.beginPath();
      layout.outline.forEach(([x, z], i) => (i ? c.lineTo(x, z) : c.moveTo(x, z)));
      c.closePath();
    };
    rect(0, 0, 312, 312, "#cedfcb");
    for (let n = 0; n < 2400; n++) {
      const x = rand() * 312 - 156,
        z = rand() * 312 - 156,
        r = 2 + rand() * 15;
      c.fillStyle = choose(["#b8cba610", "#e8eac610", "#fffceb10", "#96b99f12"]);
      c.beginPath();
      c.arc(x, z, r, 0, 6.284);
      c.fill();
    }
    // Street edges meet at the right-hand corner of the entrance.
    for (const x of [-62, 82]) rect(x, 0, 3.2, 400, "#e9e6d7");
    rect(0, -95, 400, 4.2, "#eae6d7");
    rect(0, 82, 400, 10, "#e5dfcd");
    rect(0, 82, 400, 8.35, "#87928d");
    for (const z of [78.2, 85.8]) rect(0, z, 400, 0.12, "#f5f1de");
    for (let x = -196; x < 200; x += 4.5) rect(x, 82, 2.15, 0.14, "#ffe4ac");
    for (let i = -5; i <= 5; i++) rect(site.front.x + i * 0.72, 80, 0.39, 3.2, "#fffce8");
    c.save();
    c.translate(roadX(0), 0);
    c.rotate(-angle);
    rect(4.2, 0, 11.7, 400, "#e5dfcd");
    rect(4.2, 0, 8.35, 400, "#87928d");
    rect(-1.38, 82 / Math.cos(angle), 3.4, 8.3, "#87928d");
    rect(9.66, 82 / Math.cos(angle), 3.4, 8.3, "#87928d");
    for (const x of [0.35, 8]) rect(x, 0, 0.12, 400, "#f5f1de");
    for (let z = -200; z < 200; z += 4.5) rect(4.24, z, 0.14, 2.15, "#ffe4ac");
    for (let j = 0; j < 10; j++)
      rect(0.93 + j * 0.72, site.exit.z / Math.cos(angle), 0.39, 3.1, "#f3f2de");
    c.restore();
    c.save();
    ring();
    c.fillStyle = "#96b971";
    c.fill();
    c.clip();
    for (const [x, z, w, d] of layout.paths) rect(x, z, w, d, "#dbd3b8");
    for (const [x, z, w, d] of layout.paths) rect(x, z, w - 0.38, d - 0.38, "#ece3cd");
    for (let i = -80; i <= 80; i += 1.3) {
      rect(0, i, 108, 0.035, "#403b3130");
      rect(i, 0, 0.035, 163, "#635b4130");
    }
    for (const [n, [x, z, w, d]] of layout.parking.entries()) {
      rect(x, z, w + 0.8, d + 0.8, "#f6ecd4");
      rect(x, z, w, d, "#90938a");
      for (let k = 0; k <= (n ? 7 : 12); k++)
        rect(
          n ? x : x - w / 2 + (w * k) / 12,
          n ? z - d / 2 + (d * k) / 7 : z,
          n ? w : 0.12,
          n ? 0.12 : d,
          "#fffce4",
        );
      if (!n) rect(x, z, w, 0.21, "#fee7af");
    }
    for (const [n, [x, z, w, d]] of layout.parking.entries()) {
      for (let i = 0; i < (n ? 7 : 24); i++) {
        if (rand() < 0.46) continue;
        const px = n ? x : x - w / 2 + (((i % 12) + 0.5) * w) / 12,
          pz = n ? z - d / 2 + ((i + 0.5) * d) / 7 : z + (i < 12 ? -1 : 1) * d * 0.25;
        const color = choose(["#e8e4d5", "#4e6c81", "#ab5243", "#e7ebdb", "#465454", "#b9c2ba"]);
        const a = n ? Math.PI / 2 : 0;
        box("#4a5049", px, 0.29, pz, 1.86, 0.47, 3.83, a);
        box(color, px, 0.63, pz, 1.87, 0.55, 3.93, a);
        box("#364f57", px, 0.98, pz, 1.72, 0.42, 2.39, a);
        box(color, px, 1.23, pz, 1.68, 0.12, 1.86, a);
        rect(px + 0.3, pz + 0.35, n ? 4.1 : 2.1, n ? 2.1 : 4.1, "#15261f46");
      }
    }
    for (const b of layout.buildings) {
      const [x, z, w, d] = b.rect;
      c.shadowBlur = 1.15 * unit;
      c.shadowColor = "#252610b0";
      rect(x, z, w + 0.2, d + 0.2, "#656553");
    }
    c.shadowBlur = 0;
    c.restore();
    ring();
    c.strokeStyle = "#607e57";
    c.lineWidth = 0.27;
    c.stroke();
    for (const { x, z, r } of trees) {
      const g = c.createRadialGradient(x, z, 0, x, z, r * 1.8);
      g.addColorStop(0, "#1629126b");
      g.addColorStop(1, "#29472000");
      rect(x, z, 0.3, 0.3, "#56422b");
      c.fillStyle = g;
      c.fillRect(x - r * 2, z - r * 2, r * 4, r * 4);
    }
    for (let j = 0; j < 59000; j++) {
      rect(
        rand() * 242 - 121,
        rand() * 242 - 121,
        0.03 + rand() * 0.31,
        0.12,
        rand() > 0.55 ? "#3142180e" : "#ffffff28",
      );
    }
    c.save();
    c.rotate(-angle);
    c.fillStyle = "#f4f5ed";
    c.font = "bold 1.45px sans-serif";
    c.textAlign = "center";
    c.translate(roadX(0) + 2.4, -26);
    c.rotate(Math.PI / 2);
    c.fillText("M A G A L L A N E S", 0, 0);
    c.restore();
    const fade = c.createRadialGradient(0, 0, 98, 0, 0, 151);
    fade.addColorStop(0, "#cedfcb00");
    fade.addColorStop(1, "#cedfcb");
    c.fillStyle = fade;
    c.fillRect(-156, -156, 312, 312);
  });
  const ground = new T.Mesh(
    new T.PlaneGeometry(312, 312),
    new T.MeshLambertMaterial({ map: terrain }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  world.add(ground);
  world.add(entrance(seal, true), campusEdge(low));
  box("#cedfcb", 0, -2.25, 0, 3800, 0.5, 3800);

  const points: number[] = [],
    uv: number[] = [],
    colors: number[] = [];
  const metal = paint(256, 256, (c) => {
    c.fillStyle = "#fff";
    c.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 16) {
      c.fillStyle = "#00000028";
      c.fillRect(x, 0, 3, 256);
      c.fillStyle = "#0000000f";
      c.fillRect(x + 3, 0, 6, 256);
    }
    c.fillStyle = "#00000029";
    c.fillRect(0, 0, 256, 2);
  });
  metal.wrapS = metal.wrapT = T.RepeatWrapping;
  for (const [index, b] of layout.buildings.entries()) {
    if (isFront(b.id) || isEastWing(b.id)) continue;
    const [x, z, w, d] = b.rect;
    if (b.kind === "cross") {
      box("#17634a", x, 0.57, z, w, 1, d);
      box("#207c59", x, 2, z, w - 0.15, 2, 0.64);
      box("#efbc43", x, 3, z, w, 0.14, 0.7);
      continue;
    }
    const h = 2.72 * b.floors,
      tall = b.floors >= 2;
    box("#d4ccb2", x, h / 2, z, w - 0.12, h, d - 0.12);
    box("#f6edd9", x, h - 0.21, z, w + 0.02, 0.32, d + 0.02);
    box("#52755c", x, 0.37, z, w, 0.5, d);
    for (let j = 0; j < b.floors; j++) {
      const level = 2.72 * j;
      for (const side of [1, -1]) {
        if (w > 2.15)
          box("#476364", x, level + 1.43, z + side * (d / 2 - 0.02), w - 0.59, 1.48, 0.1);
        if (d > 2.15)
          box("#485e5d", x + side * (w / 2 - 0.02), level + 1.43, z, 0.1, 1.48, d - 0.57);
        const m = Math.max(1, Math.floor(w / 2)),
          n = Math.max(1, Math.floor(d / 2));
        for (let i = 1; i < m; i++)
          box("#efead9", x - w / 2 + (i * w) / m, level + 1.42, z + (d / 2) * side, 0.22, 2, 0.13);
        for (let i = 1; i < n; i++)
          box("#efead9", x + (w / 2) * side, level + 1.42, z - d / 2 + (i * d) / n, 0.13, 2, 0.22);
      }
      if (j > 0) {
        box("#fffae9", x, level, z, w + 0.42, 0.35, d + 0.42);
        box("#21684d", x, level + 0.29, z, w + 0.32, 0.24, d + 0.32);
      }
    }
    if (b.label && w > 3 && d > 3) {
      const a = (b.face * Math.PI) / 2;
      const r = (Math.abs(b.face) === 1 ? w : d) / 2;
      box(
        "#26513e",
        x + Math.sin(a) * (r + 0.38),
        2.39,
        z + Math.cos(a) * (r + 0.38),
        2.9,
        0.24,
        1.22,
        a,
      );
      box(
        "#c2ab84",
        x + Math.sin(a) * (r + 0.34),
        0.12,
        z + Math.cos(a) * (r + 0.34),
        2.9,
        0.2,
        0.94,
        a,
      );
    }
    if (tall && w > 5 && d > 5) {
      for (let i = 0; i <= Math.round(w / 3); i++) {
        const px = x - w / 2 + 0.13 + ((w - 0.26) * i) / Math.round(w / 3);
        for (const s of [-1, 1]) box("#ffebcc", px, h / 2, z + s * (d / 2 + 0.06), 0.28, h, 0.3);
      }
    }
    const flat = b.kind === "utility" || Math.min(w, d) < 1.5;
    const tile = flat ? roof.flat : roof.panel(index);
    box(roof.edge, x, h, z, w + 0.2, 0.12, d + 0.2);
    box(tile, x, h + 0.095, z, w + 0.28, 0.15, d + 0.28);
    if (flat) continue;
    const a = w / 2 + 0.14,
      bz = d / 2 + 0.14;
    const c = Math.min(a, bz) * 0.72,
      peak = roofHeight(b),
      eave = h + 0.15;
    const along = w > d;
    const ridgeX = along ? a - c : 0,
      ridgeZ = along ? 0 : bz - c;
    const col = new T.Color(tile);
    function tri(i: number[], j: number[], k: number[], side: boolean) {
      for (const [u, v, y] of [i, j, k]) {
        points.push(x + u, y, z + v);
        uv.push((side ? u : v) * 0.37, (side ? v : u) * 0.19);
        colors.push(col.r, col.g, col.b);
      }
    }
    for (const s of [1, -1]) {
      const p = [-a * s, bz * s, eave],
        q = [a * s, bz * s, eave],
        r = [ridgeX * s, ridgeZ * s, peak],
        t = [-ridgeX * s, ridgeZ * s, peak];
      tri(p, q, r, true);
      if (along) tri(r, t, p, true);
      const rr = [a * s, -bz * s, eave],
        tt = [ridgeX * s, -ridgeZ * s, peak];
      tri(q, rr, tt, false);
      if (!along) tri(tt, r, q, false);
    }
    box(roof.ridge, x, peak + 0.05, z, ridgeX * 2 + 0.2, 0.12, ridgeZ * 2 + 0.2);
    if (tall && Math.max(w, d) > 12) {
      for (const s of [-1, 1]) {
        const u = x + s * ridgeX * 0.6,
          v = z + s * ridgeZ * 0.6;
        box(roof.edge, u, peak + 0.12, v, 1.22, 0.36, 0.94);
        box("#ead4b8", u, peak + 0.35, v, 1.2, 0.17, 0.94);
      }
    }
  }
  const roofGeo = new T.BufferGeometry();
  roofGeo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  roofGeo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  roofGeo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  roofGeo.computeVertexNormals();
  const cover = new T.Mesh(
    roofGeo,
    new T.MeshLambertMaterial({ map: metal, vertexColors: true, side: T.DoubleSide }),
  );
  cover.castShadow = cover.receiveShadow = true;
  world.add(cover);
  for (const [x, z] of layout.props.posts.points) {
    box("#274538", x, 1.66, z, 0.14, 3.32, 0.14);
    box("#f7ebbf", x, 3.4, z, 0.4, 0.27, 0.4);
  }
  for (const [x, z] of layout.props.benches.points) box("#905235", x, 0.52, z, 0.65, 0.35, 2.12);
  const mat = new T.MeshLambertMaterial();
  for (const [k, items] of instances) {
    const mesh = new T.InstancedMesh(batches[k], mat, items.length);
    items.forEach(({ matrix, color }, i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, color);
    });
    mesh.receiveShadow = mesh.castShadow = true;
    world.add(mesh);
  }
  return world;
}
