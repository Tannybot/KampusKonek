import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { looks } from "@/lib/guides";
import { fabrics, hairColors, skinColors, proportions, type Character } from "@/lib/character";

// The creator and campus use one articulated rig. Forward is local -Z.
export function student(who: string, seal: T.Texture, avatar?: Character) {
  const npc = who !== "player";
  const look = avatar ?? looks[who].character;
  const { personality, cut, accessory, outfit, build } = look;
  const hair = hairColors[look.hair],
    skin = skinColors[look.skin],
    shirt = fabrics[look.color];
  const pants = outfit === 3 ? "#183749" : "#293751",
    navy = "#17263a",
    white = "#fffaf0",
    gold = "#ffbd42";
  const bag = look.color === 0 ? "#155449" : "#23334d";
  const hairLight = "#" + new T.Color(hair).offsetHSL(0, 0, 0.014).getHexString();
  const blush = "#" + new T.Color(skin).lerp(new T.Color("#c84d3d"), 0.28).getHexString();
  const [breadth, height] = proportions[build];
  const rig = new T.Group();
  rig.name = who;
  rig.scale.set(breadth, height, breadth);
  const mat = new T.MeshStandardMaterial({ roughness: 0.79, vertexColors: true });
  function bone(parent: T.Group, x: number, y: number, z: number) {
    const joint = new T.Group();
    joint.position.set(x, y, z);
    parent.add(joint);
    return joint;
  }
  const chunks = new Map<T.Group, T.BufferGeometry[]>();
  function part(
    g: T.Group,
    c: string,
    geom: T.BufferGeometry,
    x: number,
    y: number,
    z: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    const geo = geom.index ? geom.toNonIndexed() : geom;
    if (geo !== geom) geom.dispose();
    geo.rotateX(rx);
    geo.rotateY(ry);
    geo.rotateZ(rz);
    geo.translate(x, y, z);
    geo.deleteAttribute("uv");
    const color = new T.Color(c),
      arr = new Float32Array(geo.attributes.position.count * 3);
    for (let i = 0; i < arr.length; i += 3) color.toArray(arr, i);
    geo.setAttribute("color", new T.BufferAttribute(arr, 3));
    if (!chunks.has(g)) chunks.set(g, []);
    chunks.get(g)!.push(geo);
  }
  function piece(
    g: T.Group,
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    const geo = r
      ? new RoundedBoxGeometry(w, h, d, 1, r)
      : new T.SphereGeometry(1, npc ? 10 : 16, npc ? 8 : 12).scale(w / 2, h / 2, d / 2);
    part(g, c, geo, x, y, z, rx, ry, rz);
  }
  function line(g: T.Group, c: string, r: number, ...points: number[][]) {
    const path = new T.CatmullRomCurve3(points.map(([x, y, z]) => new T.Vector3(x, y, z)));
    part(g, c, new T.TubeGeometry(path, points.length * 3, r, 6, false), 0, 0, 0);
  }
  function emblem(g: T.Group, x: number, y: number, z: number, size: number, front = true) {
    const decal = new T.Mesh(
      new T.PlaneGeometry(size, size),
      new T.MeshBasicMaterial({ map: seal, alphaTest: 0.3 }),
    );
    decal.position.set(x, y, z);
    decal.rotation.y = front ? Math.PI : 0;
    g.add(decal);
  }
  const hips = bone(rig, 0, 0.838, 0),
    body = bone(hips, 0, 0.008, 0),
    head = bone(body, 0, 0.781, -0.012);
  const eyes = bone(head, 0, 0.006, 0);
  head.scale.set(1 / breadth, 1 / height, 1 / breadth);
  const jacket = outfit === 0 || outfit === 3,
    long = outfit === 2 || jacket;
  const sleeve = outfit === 0 || outfit === 1 ? white : shirt;
  piece(hips, pants, 0, 0, 0, 0.414, 0.22, 0.306, 0.093);
  const outline = [
    [0, 0.005],
    [0.21, 0.005],
    [0.235, 0.05],
    [0.221, 0.22],
    [0.245, 0.397],
    [0.237, 0.468],
    [0.16, 0.524],
    [0.105, 0.553],
    [0, 0.55],
  ];
  part(
    body,
    shirt,
    new T.LatheGeometry(
      outline.map(([r, y]) => new T.Vector2(r, y)),
      24,
    ).scale(1, 1, 0.69),
    0,
    0,
    0,
  );
  piece(body, skin, 0, 0.555, 0, 0.18, 0.205, 0.166, 0.07);
  piece(body, jacket ? navy : shirt, 0, 0.03, 0.001, 0.45, 0.074, 0.31, 0.033);
  if (jacket) {
    piece(body, white, 0, 0.055, 0, 0.456, 0.013, 0.319, 0.005);
    piece(body, white, 0, 0.246, -0.162, 0.013, 0.48, 0.016, 0.005);
    piece(body, gold, 0, 0.432, -0.177, 0.021, 0.049, 0.015, 0.006);
  }
  if (outfit === 2) piece(body, shirt, 0, 0.492, 0.085, 0.506, 0.219, 0.36, 0.103);
  for (const side of [-1, 1]) {
    if (outfit === 1 || jacket)
      piece(
        body,
        outfit === 1 ? "#104739" : navy,
        side * 0.075,
        0.494,
        -0.098,
        0.15,
        0.115,
        0.14,
        0.027,
        0.18,
        0,
        -side * 0.43,
      );
    if (outfit === 2)
      line(
        body,
        white,
        0.008,
        [side * 0.071, 0.5, -0.13],
        [side * 0.054, 0.43, -0.177],
        [side * 0.047, 0.314, -0.181],
      );
    if (jacket || outfit === 2)
      piece(
        body,
        navy,
        side * 0.152,
        0.15,
        -0.118,
        0.018,
        0.134,
        0.021,
        0.008,
        0,
        side * 0.6,
        -side * 0.54,
      );
    if (outfit === 3 || npc)
      piece(
        body,
        gold,
        side * 0.186,
        0.472,
        -0.076,
        0.154,
        0.032,
        0.134,
        0.014,
        0,
        0,
        -side * 0.22,
      );
  }
  if (outfit === 4) piece(body, white, 0, 0.298, -0.16, 0.306, 0.094, 0.024, 0.01);
  piece(body, navy, 0, 0.514, -0.04, 0.232, 0.045, 0.2, 0.02);
  if (outfit === 1)
    for (const y of [0.432, 0.381]) piece(body, white, 0, y, -0.17, 0.019, 0.019, 0.015);
  emblem(body, 0.115, 0.357, -0.165, 0.086);
  // Layered face, brows, eyelids and locks that frame the temples.
  piece(head, skin, 0, 0.039, 0.004, 0.574, 0.605, 0.542, 0.235);
  piece(head, skin, 0, -0.097, -0.05, 0.473, 0.326, 0.412);
  piece(head, skin, 0, -0.055, -0.268, 0.066, 0.061, 0.053);
  for (const s of [-1, 1]) {
    piece(head, skin, s * 0.278, -0.011, 0, 0.107, 0.147, 0.099);
    piece(head, blush, s * 0.307, -0.011, -0.025, 0.04, 0.073, 0.043);
    piece(head, blush, s * 0.17, -0.068, -0.237, 0.065, 0.032, 0.011, 0, 0, -s * 0.48);
    piece(eyes, white, s * 0.116, 0, -0.253, 0.112, 0.118, 0.049);
    piece(eyes, "#34202a", s * 0.109, 0.002, -0.274, 0.081, 0.104, 0.03);
    piece(eyes, "#1d1926", s * 0.108, 0.014, -0.283, 0.068, 0.075, 0.022);
    piece(eyes, "#fffefa", s * 0.109 - 0.012, 0.03, -0.295, 0.025, 0.027, 0.011);
    piece(eyes, "#f6d499", s * 0.109 + 0.014, -0.024, -0.292, 0.013, 0.01, 0.005);
    line(
      eyes,
      hair,
      0.009,
      [s * 0.058, 0.033, -0.27],
      [s * 0.105, 0.061, -0.273],
      [s * 0.17, 0.035, -0.254],
    );
    line(
      head,
      hair,
      0.014,
      [s * 0.057, 0.099, -0.259],
      [s * 0.122, 0.125, -0.253],
      [s * 0.175, 0.105, -0.232],
    );
  }
  const smile = [0.17, 0.34, 0.18, 0.085, 0.12, 0.195][personality];
  line(
    head,
    "#78372c",
    0.009,
    [-smile * 0.42, -0.116, -0.253],
    [0, -0.139, -0.26],
    [smile * 0.43, -0.114, -0.253],
  );
  if (personality === 1 || who === "mj-luis") {
    piece(head, "#7e3833", 0, -0.143, -0.251, 0.183, 0.069, 0.028);
    piece(head, white, 0, -0.133, -0.264, 0.149, 0.032, 0.014);
  }
  if (who === "alexander") {
    piece(head, hair, 0, -0.221, -0.175, 0.144, 0.082, 0.109);
    for (const s of [-1, 1])
      piece(head, hair, s * 0.049, -0.103, -0.262, 0.107, 0.023, 0.021, 0, 0, 0, -s * 0.23);
  }
  const short = cut === 7 || accessory === 3;
  piece(head, hair, 0, 0.173, 0.069, 0.628, short ? 0.405 : 0.481, 0.591);
  piece(head, hair, 0, 0.068, 0.131, 0.58, 0.451, 0.37, 0.154);
  for (const s of [-1, 1]) {
    piece(head, hair, s * 0.26, 0.118, -0.078, 0.093, 0.265, 0.193, 0, -0.35);
    if (cut === 6 || cut === 3 || cut === 5) {
      piece(
        head,
        hair,
        s * 0.258,
        0.022,
        0.104,
        0.176,
        cut === 6 ? 0.588 : 0.417,
        0.346,
        0.079,
        0.12,
        0,
        s * 0.085,
      );
      piece(head, hairLight, s * 0.257, 0.099, -0.14, 0.053, 0.35, 0.076, 0, 0.26, 0, -s * 0.15);
      piece(head, gold, s * 0.296, -0.081, -0.041, 0.035, 0.053, 0.043);
    }
  }
  if (cut === 3) {
    piece(head, hair, 0, -0.046, 0.392, 0.312, 0.649, 0.265, 0, -0.32);
    piece(head, gold, 0, 0.185, 0.309, 0.246, 0.12, 0.153);
  }
  if (cut === 5) {
    piece(head, shirt, 0, 0.355, 0.128, 0.28, 0.128, 0.255);
    piece(head, hair, 0, 0.462, 0.15, 0.39, 0.304, 0.363);
  }
  if (cut === 6) piece(head, hair, 0, -0.041, 0.192, 0.545, 0.549, 0.267, 0.109);
  if (cut === 2 && !short) {
    for (let j = 0; j < 23; j++) {
      const a = j * 2.4;
      piece(
        head,
        j % 4 ? hair : hairLight,
        0.25 * Math.cos(a),
        0.258 + 0.074 * Math.sin(j * 1.13),
        0.23 * Math.sin(a),
        0.207,
        0.22,
        0.209,
      );
    }
    piece(head, hair, 0, 0.34, 0.002, 0.5, 0.24, 0.52);
  } else {
    const parted = cut === 1 || cut === 6;
    for (let i = -4; i <= 4; i++) {
      const s = Math.sign(i || 1),
        f = Math.abs(i) / 4,
        side = parted ? -s : cut === 4 ? Math.sin(i * 2.1) : 1;
      const x = i * 0.063 - (parted ? s * 0.012 : 0.025);
      const y =
        (short ? 0.272 : cut === 4 ? 0.236 : 0.268) -
        f * 0.055 +
        (parted ? 0.07 * (1 - f) : 0.013 * Math.cos(i * 3));
      piece(
        head,
        i % 3 ? hair : hairLight,
        x,
        y,
        -0.203 + f * f * 0.118,
        0.145,
        short ? 0.17 : 0.333,
        0.191,
        0,
        0.37,
        side * 0.16,
        -side * 0.7,
      );
      if (!short)
        piece(
          head,
          i % 2 ? hair : hairLight,
          i * 0.059,
          0.319 - f * 0.071,
          0.01,
          0.141,
          0.212,
          0.406,
          0,
          0.31,
          0,
          -side * 0.83,
        );
    }
  }
  if (accessory === 3) {
    piece(head, shirt, 0, 0.288, 0.015, 0.679, 0.38, 0.685);
    piece(head, navy, 0, 0.215, -0.259, 0.685, 0.052, 0.42, 0.024);
    piece(head, shirt, 0, 0.231, -0.267, 0.687, 0.037, 0.432, 0.018);
    emblem(head, 0, 0.344, -0.324, 0.11);
  }
  if (accessory === 1) {
    for (const s of [-1, 1]) {
      const x = s * 0.119;
      for (const t of [-1, 1]) {
        piece(head, navy, x, 0.006 + t * 0.081, -0.299, 0.212, 0.022, 0.022, 0.01);
        piece(head, navy, x + t * 0.103, 0.006, -0.299, 0.021, 0.166, 0.022, 0.01);
      }
      line(
        head,
        navy,
        0.012,
        [s * 0.22, 0.055, -0.295],
        [s * 0.283, 0.07, -0.141],
        [s * 0.28, 0.055, 0.008],
      );
    }
    piece(head, navy, 0, 0.045, -0.299, 0.055, 0.023, 0.021, 0.009);
  }
  if (accessory === 2) {
    line(
      head,
      navy,
      0.036,
      [-0.32, 0, 0],
      [-0.315, 0.29, 0],
      [0, 0.455, 0],
      [0.315, 0.29, 0],
      [0.32, 0, 0],
    );
    for (const s of [-1, 1]) {
      piece(head, navy, s * 0.324, 0.01, 0, 0.134, 0.221, 0.236, 0.065);
      piece(head, shirt, s * 0.376, 0.01, 0, 0.062, 0.172, 0.17, 0.03);
      piece(head, white, s * 0.407, 0.01, 0, 0.012, 0.063, 0.062);
    }
  }

  if (!npc) {
    for (const s of [-1, 1]) {
      line(
        body,
        bag,
        0.031,
        [s * 0.177, 0.127, 0.2],
        [s * 0.216, 0.492, 0.115],
        [s * 0.17, 0.528, -0.02],
        [s * 0.178, 0.411, -0.142],
        [s * 0.22, 0.212, -0.094],
        [s * 0.208, 0.135, 0.16],
      );
      piece(body, gold, s * 0.184, 0.348, -0.154, 0.067, 0.031, 0.03, 0.01);
    }
    piece(body, bag, 0, 0.265, 0.233, 0.471, 0.534, 0.233, 0.102);
    piece(body, navy, 0, 0.26, 0.336, 0.406, 0.431, 0.102, 0.049);
    piece(body, shirt, 0, 0.28, 0.344, 0.393, 0.392, 0.102, 0.047);
    piece(body, gold, 0, 0.152, 0.387, 0.358, 0.124, 0.099, 0.046);
    piece(body, bag, 0, 0.152, 0.405, 0.345, 0.122, 0.094, 0.045);
    piece(body, white, 0, 0.169, 0.452, 0.15, 0.015, 0.012, 0.005);
    piece(body, bag, 0, 0.535, 0.217, 0.175, 0.084, 0.073, 0.031);
    piece(body, "#64bdcb", 0.226, 0.244, 0.269, 0.081, 0.197, 0.089, 0.029);
    piece(body, white, 0.226, 0.356, 0.27, 0.059, 0.036, 0.069, 0.013);
    emblem(body, 0, 0.343, 0.4, 0.131, false);
  } else {
    // Shoulder stripes and ID lanyard on each guide's green campus polo.
    for (const s of [-1, 1])
      line(
        body,
        "#fac046",
        0.007,
        [s * 0.1, 0.544, -0.054],
        [s * 0.081, 0.426, -0.17],
        [0, 0.243, -0.174],
      );
    piece(body, white, 0, 0.197, -0.174, 0.099, 0.129, 0.023, 0.011);
    emblem(body, 0, 0.194, -0.187, 0.083);
  }
  const limbs = [-1, 1].map((s) => {
    const thigh = bone(hips, s * 0.113, 0, 0),
      knee = bone(thigh, 0, -0.377, 0),
      foot = bone(knee, 0, -0.377, 0);
    const shoulder = bone(body, s * 0.255, 0.421, 0),
      elbow = bone(shoulder, 0, -0.271, 0);
    piece(thigh, pants, 0, -0.174, 0, 0.201, 0.468, 0.256, 0.095);
    piece(knee, pants, 0, -0.136, 0.002, 0.168, 0.448, 0.202, 0.079);
    piece(knee, "#40546a", 0, -0.285, 0, 0.17, 0.056, 0.203, 0.011);
    piece(knee, white, 0, -0.342, 0, 0.127, 0.092, 0.159, 0.035);
    piece(foot, white, 0, 0.001, -0.045, 0.184, 0.155, 0.319, 0.068);
    piece(foot, navy, 0, -0.054, -0.046, 0.192, 0.052, 0.334, 0.022);
    piece(foot, white, 0, -0.042, -0.048, 0.197, 0.041, 0.341, 0.018);
    piece(foot, shirt, s * 0.087, 0.015, -0.04, 0.021, 0.044, 0.182, 0.01, 0.31);
    piece(foot, shirt, 0, 0.03, 0.106, 0.107, 0.053, 0.022, 0.01);
    for (let i = 0; i < 3; i++)
      piece(foot, navy, 0, 0.075 - i * 0.006, -0.045 - i * 0.029, 0.103, 0.013, 0.012, 0.005);
    piece(shoulder, sleeve, 0, -0.047, 0, 0.181, 0.263, 0.219, 0.081);
    piece(shoulder, long ? sleeve : skin, 0, -0.194, 0, long ? 0.153 : 0.13, 0.234, 0.159, 0.061);
    piece(shoulder, shirt, 0, -0.155, 0, 0.174, 0.042, 0.193, 0.015);
    piece(shoulder, gold, 0, -0.136, 0, 0.174, 0.013, 0.194, 0.005);
    piece(elbow, long ? sleeve : skin, 0, -0.092, 0, long ? 0.146 : 0.116, 0.279, 0.14, 0.056);
    if (long) piece(elbow, shirt, 0, -0.199, 0, 0.143, 0.068, 0.149, 0.022);
    piece(elbow, skin, 0, -0.267, 0, 0.128, 0.164, 0.153, 0.055);
    piece(elbow, skin, -s * 0.042, -0.25, -0.061, 0.07, 0.085, 0.071);
    if (s === 1) {
      const band = who === "mj-luis" ? gold : navy;
      piece(elbow, band, 0, -0.206, 0, 0.15, 0.049, 0.156, 0.02);
      piece(elbow, band, s * 0.075, -0.205, 0, 0.034, 0.077, 0.082, 0.016);
      piece(elbow, "#608fa1", s * 0.094, -0.205, 0, 0.01, 0.049, 0.055, 0.004);
    }
    return { s, thigh, knee, foot, shoulder, elbow };
  });
  for (const [g, geos] of chunks) {
    const mesh = new T.Mesh(mergeGeometries(geos), mat);
    mesh.castShadow = mesh.receiveShadow = true;
    g.add(mesh);
    geos.forEach((geo) => geo.dispose());
  }
  let phase = 0,
    weight = 0,
    run = 0,
    lean = 0,
    wave = 0;
  function animate(t: number, dt: number, speed: number, turn = 0, greet = false) {
    const { damp, smoothstep, clamp } = T.MathUtils;
    weight = damp(weight, smoothstep(speed, 0, 1.25), 13, dt);
    run = damp(run, smoothstep(speed, 3.25, 5.8), 8, dt);
    lean = damp(lean, clamp(turn, -1, 1) * weight, 9, dt);
    const step = 0.334 + run * 0.13;
    phase += dt * Math.min(17, (Math.PI * speed) / (2 * step * height));
    const cycle = Math.sin(phase) * weight,
      breath = Math.sin(t * 2.65),
      idle = 1 - weight;
    const energy = personality === 3 ? 1.7 : personality === 5 ? 0.48 : 1;
    const sway = Math.sin(t * 1.64 + personality) * idle * energy;
    const gesture = (personality === 1 || greet) && Math.sin(t * 1.25 + personality) > 0.24;
    wave = damp(wave, gesture ? idle : 0, 5, dt);
    hips.position.x = 0.02 * sway + 0.022 * weight * Math.cos(phase);
    hips.position.y =
      0.828 +
      0.006 * breath * idle * energy -
      cycle * cycle * (0.071 + run * 0.048) +
      0.041 * weight * run;
    body.rotation.x =
      -0.018 * breath - weight * (0.092 + 0.186 * run) - (personality === 0 ? 0.046 * idle : 0);
    body.rotation.y = -cycle * 0.16 + 0.05 * sway;
    body.rotation.z = 0.038 * sway + lean * 0.15 + 0.035 * cycle;
    hips.rotation.y = cycle * 0.092;
    head.rotation.y = 0.11 * sway - 0.055 * cycle - 0.18 * lean;
    head.rotation.x = 0.022 * breath - body.rotation.x * 0.71;
    head.rotation.z =
      -0.049 * sway - body.rotation.z * 0.48 + (personality === 2 ? 0.095 * idle : 0);
    eyes.scale.y = 0.1 + 0.9 * smoothstep(Math.abs(Math.sin(t * 0.86 + personality)), 0.014, 0.086);
    for (const { s, thigh, knee, foot, shoulder, elbow } of limbs) {
      // Solve the two equal leg segments to keep the stance shoe on the ground.
      const swing = Math.max(0, s * Math.cos(phase)) * weight;
      const forward = s * cycle * step + idle * s * 0.05;
      const drop = hips.position.y - 0.083 - (0.139 + 0.164 * run) * swing * swing;
      const bend = Math.acos(clamp(Math.hypot(drop, forward) / 0.754, 0, 1));
      thigh.rotation.x = Math.atan2(forward, drop) + bend;
      thigh.rotation.z = s * 0.041 * idle;
      knee.rotation.x = -2 * bend;
      foot.rotation.x = 2 * bend - thigh.rotation.x - 0.31 * swing;
      foot.rotation.y = -s * 0.091;
      shoulder.rotation.x = -s * cycle * (0.64 + run * 0.27) - 0.094 + 0.045 * breath * idle;
      shoulder.rotation.z = s * (0.145 + 0.024 * breath + weight * 0.05);
      elbow.rotation.x = 0.21 + weight * (0.38 + run * 0.59) - s * cycle * 0.08;
      elbow.rotation.z = 0;
      if (s === 1) {
        shoulder.rotation.z += wave * (1.87 + 0.14 * Math.cos(t * 4));
        shoulder.rotation.x += wave * 0.45;
        elbow.rotation.z = wave * (0.99 + 0.35 * Math.cos(t * 6));
      } else if (personality === 2 || personality === 4) {
        shoulder.rotation.x += idle * 0.25;
        shoulder.rotation.z -= 0.29 * idle;
        elbow.rotation.z += 0.86 * idle;
        elbow.rotation.x += idle * (personality === 4 ? 1.58 : 0.57);
      }
    }
  }
  return { rig, animate };
}
