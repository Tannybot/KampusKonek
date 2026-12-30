import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export function student(who = "player") {
  const rig = new T.Group(),
    skin = who === "maya" ? "#eaa374" : "#cc855f",
    hair = who === "maya" ? "#512d28" : "#262134",
    shirt = who === "maya" ? "#ffb82e" : who === "nico" ? "#19ae8b" : "#fffdf6",
    pants = "#263552",
    navy = "#172642",
    bag = "#126055",
    zip = "#eeab39",
    white = "#fffdf3";
  const mat = new T.MeshStandardMaterial({ roughness: 0.82, vertexColors: true });
  const group = (parent: T.Group, x: number, y: number, z: number) => {
    const g = new T.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  };
  const chunks = new Map<T.Group, T.BufferGeometry[]>();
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
    let geo: T.BufferGeometry;
    if (!r) geo = new T.SphereGeometry(1, 16, 12).scale(w / 2, h / 2, d / 2).toNonIndexed();
    else geo = new RoundedBoxGeometry(w, h, d, 2, r);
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
  const hips = group(rig, 0, 0.77, 0),
    body = group(hips, 0, 0.02, 0),
    head = group(body, 0, 0.7, -0.02);
  piece(hips, pants, 0, -0.018, 0, 0.41, 0.224, 0.288, 0.092);
  piece(body, shirt, 0, 0.244, 0, 0.492, 0.553, 0.315, 0.135);
  piece(body, shirt, 0, 0.058, 0, 0.46, 0.115, 0.337, 0.05);
  piece(body, skin, 0, 0.538, 0, 0.18, 0.206, 0.184, 0.07);
  piece(body, white, 0, 0.496, 0, 0.29, 0.107, 0.27, 0.046);
  // Face, ears and sculpted hair.
  piece(head, skin, 0, 0.035, 0, 0.54, 0.536, 0.516, 0.228);
  piece(head, skin, 0, -0.038, -0.259, 0.062, 0.065, 0.04);
  piece(head, "#873e39", 0, -0.1, -0.237, 0.089, 0.023, 0.02, 0.01);
  piece(head, hair, 0, 0.147, 0.043, 0.613, 0.49, 0.566, 0.217);
  piece(head, hair, 0, 0.087, 0.13, 0.565, 0.428, 0.421, 0.2);
  for (let i = -3; i <= 3; i++) {
    piece(
      head,
      i % 2 ? hair : "#30283a",
      i * 0.079,
      0.042 + Math.abs(i) * 0.012,
      0.246 - Math.abs(i) * 0.021,
      0.139,
      0.265,
      0.174,
      0,
      -0.28,
      0,
      0.4,
    );
    piece(
      head,
      i % 3 ? "#302538" : hair,
      i * 0.077,
      0.244 - Math.abs(i) * 0.024,
      -0.155,
      0.156,
      0.273,
      0.252,
      0,
      0.22,
      0,
      -0.6,
    );
  }
  for (let i = 0; i < 5; i++)
    piece(head, "#35283a", (i - 2) * 0.074, 0.338, 0.028, 0.134, 0.206, 0.325, 0, 0.28, 0, -0.97);
  for (const s of [-1, 1]) {
    piece(head, skin, s * 0.26, 0.003, -0.016, 0.098, 0.145, 0.09);
    piece(head, hair, s * 0.236, 0.1, -0.119, 0.097, 0.234, 0.146, 0, -0.28);
    piece(head, "#262337", s * 0.101, 0.009, -0.249, 0.048, 0.074, 0.024);
    piece(head, white, s * 0.096, 0.023, -0.26, 0.016, 0.018, 0.009);
    piece(head, hair, s * 0.107, 0.085, -0.247, 0.085, 0.018, 0.014, 0.008, 0, 0, s * 0.11);
    piece(head, "#f59073", s * 0.159, -0.048, -0.23, 0.06, 0.03, 0.013);
    piece(body, "#0b7765", s * 0.055, 0.366, -0.165, 0.024, 0.31, 0.019, 0.009, 0, 0, -s * 0.34);
    if (who === "player") {
      piece(body, bag, s * 0.161, 0.314, 0.014, 0.086, 0.459, 0.385, 0.04, 0, 0, -s * 0.065);
      piece(body, zip, s * 0.157, 0.368, -0.18, 0.088, 0.037, 0.046, 0.013);
    }
    if (who === "maya") {
      piece(head, hair, s * 0.23, 0.002, 0.117, 0.19, 0.477, 0.289, 0, -0.24);
      piece(head, zip, s * 0.265, -0.088, -0.027, 0.043, 0.061, 0.041);
    }
  }
  if (who === "maya") {
    piece(head, hair, 0, 0.038, 0.311, 0.31, 0.48, 0.29);
    piece(head, zip, 0, 0.193, 0.271, 0.25, 0.106, 0.177);
  }
  piece(body, white, 0, 0.216, -0.18, 0.105, 0.135, 0.026, 0.015);
  piece(body, bag, 0, 0.247, -0.198, 0.095, 0.037, 0.013, 0.005);
  if (who === "player") {
    piece(body, navy, 0, 0.256, 0.237, 0.44, 0.508, 0.246, 0.104);
    piece(body, bag, 0, 0.263, 0.272, 0.42, 0.493, 0.22, 0.097);
    piece(body, "#0d4643", 0, 0.49, 0.252, 0.184, 0.121, 0.056, 0.028);
    piece(body, "#26917a", 0, 0.384, 0.338, 0.402, 0.217, 0.116, 0.056);
    piece(body, "#ec9b33", 0, 0.166, 0.392, 0.345, 0.192, 0.091, 0.043);
    piece(body, "#ffbb45", 0, 0.188, 0.409, 0.343, 0.132, 0.069, 0.031);
    piece(body, navy, 0, 0.21, 0.445, 0.296, 0.014, 0.01, 0.005);
    piece(body, "#d17936", 0, 0.04, 0.32, 0.427, 0.095, 0.182, 0.035);
    piece(body, white, 0, 0.352, 0.4, 0.103, 0.103, 0.016, 0.018, 0, 0, 0.785);
    piece(body, bag, 0, 0.352, 0.411, 0.013, 0.063, 0.01, 0.004, 0, 0, -0.38);
    piece(body, bag, -0.023, 0.352, 0.411, 0.013, 0.063, 0.01, 0.004, 0, 0, -0.38);
    for (const s of [-1, 1]) {
      piece(body, "#183e43", s * 0.219, 0.162, 0.247, 0.079, 0.21, 0.162, 0.038);
      piece(body, zip, s * 0.175, 0.307, 0.386, 0.03, 0.092, 0.024, 0.01);
    }
    piece(body, "#74c9e5", 0.221, 0.262, 0.254, 0.074, 0.148, 0.104, 0.029);
    piece(body, white, 0.221, 0.343, 0.254, 0.065, 0.04, 0.069, 0.012);
  }
  const legs: T.Group[] = [],
    arms: T.Group[] = [],
    knees: T.Group[] = [],
    elbows: T.Group[] = [];
  for (const s of [-1, 1]) {
    const leg = group(hips, s * 0.112, -0.025, 0),
      knee = group(leg, 0, -0.319, 0);
    const arm = group(body, s * 0.257, 0.427, 0),
      elbow = group(arm, 0, -0.244, 0);
    legs.push(leg);
    knees.push(knee);
    arms.push(arm);
    elbows.push(elbow);
    piece(leg, pants, 0, -0.14, 0, 0.192, 0.414, 0.228, 0.085);
    piece(knee, pants, 0, -0.126, 0.006, 0.165, 0.359, 0.19, 0.07);
    piece(knee, "#374963", 0, -0.27, 0, 0.174, 0.067, 0.202, 0.018);
    piece(knee, white, 0, -0.316, 0, 0.133, 0.097, 0.153, 0.035);
    piece(knee, navy, 0, -0.342, -0.04, 0.184, 0.138, 0.311, 0.058);
    piece(knee, white, 0, -0.39, -0.042, 0.194, 0.058, 0.322, 0.022);
    piece(knee, white, 0, -0.342, 0.113, 0.123, 0.061, 0.016, 0.007);
    piece(knee, zip, 0, -0.322, 0.121, 0.049, 0.05, 0.014, 0.006);
    piece(arm, skin, 0, -0.151, 0, 0.117, 0.271, 0.133, 0.054);
    piece(arm, shirt, 0, -0.068, 0, 0.182, 0.243, 0.214, 0.078);
    piece(arm, shirt, 0, -0.17, 0, 0.169, 0.066, 0.193, 0.021);
    piece(elbow, skin, 0, -0.089, 0, 0.111, 0.235, 0.126, 0.054);
    piece(elbow, skin, 0, -0.243, -0.006, 0.119, 0.153, 0.124);
    piece(elbow, skin, -s * 0.036, -0.222, -0.046, 0.071, 0.085, 0.071);
    if (s === 1) piece(elbow, navy, 0, -0.15, 0, 0.123, 0.055, 0.134, 0.022);
  }
  for (const [g, geos] of chunks) {
    const mesh = new T.Mesh(mergeGeometries(geos), mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    g.add(mesh);
    geos.forEach((geo) => geo.dispose());
  }
  let phase = 0,
    weight = 0;
  function animate(t: number, dt: number, speed: number) {
    const run = speed > 4;
    phase += dt * (run ? 12 : 8.7);
    weight = T.MathUtils.damp(weight, speed > 0.2 ? 1 : 0, 12, dt);
    const wave = Math.sin(phase) * weight,
      breath = Math.sin(t * 2.8);
    hips.position.y = 0.772 + 0.008 * breath + Math.abs(wave) * (run ? 0.081 : 0.044);
    body.rotation.x = -weight * (run ? 0.23 : 0.075) - 0.014 * breath;
    body.rotation.y = -wave * 0.095;
    head.rotation.y = Math.sin(t * 0.96) * 0.086 * (1 - weight);
    head.rotation.x = 0.017 * breath;
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1;
      legs[i].rotation.x = s * wave * (run ? 0.91 : 0.64);
      knees[i].rotation.x = -(
        0.04 +
        weight * Math.max(0, -s * Math.cos(phase)) * (run ? 1.34 : 0.76)
      );
      arms[i].rotation.x = -s * wave * (run ? 0.86 : 0.5) - 0.085;
      arms[i].rotation.z = s * (0.14 + 0.025 * breath);
      elbows[i].rotation.x = 0.15 + weight * (run ? 1.04 : 0.28);
      if (who === "maya" && i === 1) {
        arms[i].rotation.z = 1.95 + 0.1 * Math.cos(t * 3);
        arms[i].rotation.x = 0.48;
        elbows[i].rotation.z = 1 + 0.34 * Math.cos(t * 5);
      }
    }
  }
  return { rig, animate };
}
