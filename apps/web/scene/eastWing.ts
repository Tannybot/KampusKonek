import * as T from "three";
import layout from "@world/layout.json";
import { isEastWing } from "@world/site";
import { frontHeight, site, wingDeck, wingEave, wingRise } from "./site";
import type { Part } from "./perimeter";

const white = "#ecf1ed",
  ice = "#d5e1e4",
  concrete = "#a9b4b9";
const glass = "#244054",
  frame = "#536672",
  sill = "#889392";
const aqua = "#67bac0",
  edge = "#215460",
  blue = "#327baf",
  red = "#b84d53";

// Right Side.png looks along the tapered street from the end of the main
// frontage. Ground floors keep the traced steps. The upper balconies bridge them.
export function eastWing(group: T.Group, box: Part, cylinder: Part, low: boolean) {
  corner(box, cylinder, low);
  const { west, north, south } = site.east;
  const east = 43.35;
  const span = south - north,
    middle = (south + north) / 2;
  const width = east - west,
    midX = (east + west) / 2;

  // The service row and its passage are still separate at walking height.
  const units = layout.buildings.filter((b) => isEastWing(b.id));
  for (const {
    id,
    rect: [x, z, w, d],
  } of units) {
    box(ice, x, 1.73, z, w - 0.035, 3.46, d - 0.035);
    box("#75888b", x, 0.21, z, w, 0.42, d);
    if (id.startsWith("east-") && id !== "east-store") {
      const outside = x + w / 2;
      box(frame, outside, 1.7, z, 0.08, 2.52, d - 0.56);
      box(glass, outside + 0.04, 1.72, z, 0.04, 2.26, d - 0.8);
      box(white, outside + 0.05, 1.72, z, 0.06, 2.4, 0.095);
      box(concrete, outside + 0.08, 2.82, z, 0.19, 0.12, d - 0.38);
      box(white, outside + 0.04, 1.64, z + d / 2 - 0.19, 0.14, 3.28, 0.35);
    } else {
      const count = Math.max(1, Math.round(d / 3.8));
      for (let i = 0; i < count; i++) {
        const cz = z - d / 2 + ((i + 0.5) * d) / count;
        box(frame, x - w / 2, 1.48, cz, 0.09, 2.96, d / count - 0.66);
        box("#627f89", x - w / 2 - 0.06, 1.67, cz, 0.06, 2.45, d / count - 0.91);
        box(ice, x - w / 2 - 0.1, 1.58, cz, 0.06, 2.8, 0.085);
        box("#277563", x - w / 2 - 0.25, 3.11, cz, 0.7, 0.16, d / count - 0.09);
      }
    }
  }
  box(ice, midX, (3.42 + wingDeck) / 2, middle, width, wingDeck - 3.42, span);
  // Long recessed windows facing the internal lane and the two ends.
  for (const x of [west, east]) {
    box(glass, x, 5.39, middle, 0.12, 2.21, span - 0.44);
    box(white, x, 4.24, middle, 0.26, 0.14, span);
    for (let i = 0; i <= 12; i++)
      box(ice, x, 5.39, north + 0.2 + (i * (span - 0.4)) / 12, 0.22, 2.35, i % 3 ? 0.09 : 0.34);
  }
  for (const z of [north, south]) {
    box(glass, midX, 5.45, z, width - 0.6, 2.1, 0.13);
    for (let i = 1; i < 6; i++) box(white, west + (i * width) / 6, 5.45, z, 0.14, 2.19, 0.21);
    box(sill, midX, 4.32, z, width, 0.18, 0.38);
  }

  const row = units.filter((b) => /^east-\d+$/.test(b.id));
  const first = row[0].rect,
    last = row[row.length - 1].rect;
  const z0 = first[1] - first[3] / 2;
  const x0 = first[0] + first[2] / 2;
  const slope = (last[0] + last[2] / 2 - x0) / (south - z0);
  const yaw = Math.atan(slope);
  const streetFace = (z: number) => x0 + (z - z0) * slope;
  const deck = wingDeck;
  const count = 7,
    bay = (south - z0) / count;
  // White framed ribbon glazing, projecting concrete shades and wall-mounted
  // condensers. The terraces widen toward the entrance end of the street.
  for (let i = 0; i < count; i++) {
    const z = z0 + (i + 0.5) * bay,
      x = streetFace(z);
    const levels = i < 3 ? 1 : 2;
    const depth = bay / Math.cos(yaw);
    for (let j = 0; j < levels; j++) {
      const y = 3.5 + j * (deck - 3.5);
      const w = x - east;
      box(white, east + w / 2, y + 1.78, z, w, 3.56, bay - 0.01);
      box(ice, x + 0.02, y + 1.78, z, 0.66, 3.6, depth, yaw);
      box(glass, x + 0.37, y + 2.05, z, 0.075, 1.94, depth - 0.18, yaw);
      box("#385769", x + 0.414, y + 2.6, z, 0.023, 0.7, depth - 0.32, yaw);
      box(white, x + 0.42, y + 2.05, z, 0.12, 1.96, 0.075, yaw);
      box(sill, x + 0.58, y + 3.28, z, 1.1, 0.2, depth + 0.016, yaw);
      box(concrete, x + 1.12, y + 3.25, z, 0.085, 0.22, depth, yaw);
      box(white, x + 0.44, y + 0.08, z, 0.68, 0.22, depth, yaw);
      if ((i + j) % 3 !== 1) condenser(box, cylinder, x + 0.65, y + 0.73, z + 0.96, low);
    }
    // Top slab and white parapet, with a lower sill along the open deck.
    const y = levels === 2 ? 10.8 : deck;
    const w = x - east + 0.18;
    box(levels === 2 ? "#52595e" : blue, east + w / 2, y, z, w, 0.2, bay);
    box(white, x + 0.48, y + 0.42, z, 0.2, 0.87, depth + 0.03, yaw);
    box(ice, x + 0.46, y + 0.9, z, 0.28, 0.1, depth + 0.04, yaw);
    if (levels === 2) {
      box(white, east + 0.38, y + 0.47, z, 0.18, 0.92, bay);
      box(aqua, east + 0.72, y + 0.13, z, 0.53, 0.06, bay);
    }
    if (i === 0 || i === count - 1 || i === 3)
      box(
        ice,
        east + w / 2,
        y + 0.45,
        z + (i === count - 1 ? 1 : -1) * (bay / 2 - 0.1),
        w,
        0.94,
        0.2,
      );
  }
  // The open, blue and red upper deck is set back under the curved canopy.
  box(blue, midX, deck, middle, width + 0.15, 0.2, span);
  box(red, midX + 0.38, deck + 0.109, middle, width - 1.68, 0.025, span - 6.2);
  box(ice, west, (deck + wingEave) / 2, middle, 0.23, wingEave - deck, span);
  box(glass, west - 0.13, deck + 1.82, middle, 0.09, 1.83, span - 0.42);
  for (let i = 0; i <= 14; i++) {
    const z = north + 0.2 + (i * (span - 0.4)) / 14;
    box(ice, west - 0.16, deck + 1.82, z, 0.14, 2.03, 0.14);
    if (i % 2 === 0) {
      box(white, east - 0.22, deck + 1.52, z, 0.36, 3.04, 0.32);
      const height = ceiling(z) - deck - 0.26;
      box(white, east - 0.22, deck + height / 2, z, 0.23, height, 0.25);
    }
  }
  for (const z of [north, south]) {
    box(white, midX, deck + 1.6, z, width, 3.21, 0.26);
    box(glass, midX, deck + 1.94, z, width - 0.6, 1.63, 0.29);
    for (let i = 1; i < 9; i++) box(ice, west + (i * width) / 9, deck + 1.94, z, 0.08, 1.7, 0.32);
  }
  box(ice, east - 0.35, deck + 1.69, north + 1.81, 0.24, 3.4, 3.61);
  box("#549489", east - 0.214, deck + 1.4, north + 2.74, 0.05, 2.75, 1.22);
  canopy(group, box, west - 0.55, east + 0.25, low);
}

function ceiling(z: number) {
  const { north, south } = site.east;
  const t = (2 * z - north - south) / (south - north + 0.92);
  return wingEave + wingRise * (1 - t * t);
}

function condenser(box: Part, cylinder: Part, x: number, y: number, z: number, low: boolean) {
  box("#e2e6e3", x, y, z, 0.41, 0.66, 0.95);
  cylinder("#788389", x + 0.215, y, z + 0.095, 0.47, 0.06, 0.47, 0, 0, Math.PI / 2);
  if (!low) {
    for (let i = -2; i <= 2; i++)
      box("#c9d0d2", x + 0.25, y + i * 0.079, z + 0.095, 0.03, 0.028, 0.42);
    box("#aab6b7", x, y - 0.37, z, 0.53, 0.08, 0.95);
  }
}

// Continuous cambered roof with a dark underside, rolled metal seams and a
// contrasting fascia. Vertex colors keep the bands in a single draw call.
function canopy(group: T.Group, box: Part, x0: number, x1: number, low: boolean) {
  const { north, south } = site.east;
  const segments = low ? 16 : 32;
  const vertices: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  function ribbon(x: number, y: number, u: number, v: number, c: string) {
    const color = new T.Color(c);
    const first = vertices.length / 3;
    for (let i = 0; i <= segments; i++) {
      const z = north - 0.46 + ((south - north + 0.92) * i) / segments;
      const h = ceiling(z);
      vertices.push(x, h + y, z, u, h + v, z);
      for (let j = 0; j < 2; j++) colors.push(color.r, color.g, color.b);
      const k = first + i * 2;
      if (i) indices.push(k - 2, k, k - 1, k - 1, k, k + 1);
    }
  }
  ribbon(x0, 0, x1, 0, "#39848a");
  ribbon(x1, -0.32, x0, -0.32, "#305765");
  for (const x of [x0, x1]) {
    ribbon(x, 0.045, x, -0.08, edge);
    ribbon(x, -0.08, x, -0.36, white);
    ribbon(x, -0.36, x, -0.43, edge);
  }
  const ribs = low ? 12 : 24;
  for (let i = 1; i < ribs; i++) {
    const x = x0 + (i * (x1 - x0)) / ribs;
    ribbon(x - 0.045, 0.008, x, 0.052, "#55999b");
    ribbon(x, 0.052, x + 0.045, 0.008, "#256a78");
  }
  for (const z of [north - 0.46, south + 0.46]) {
    box(edge, (x0 + x1) / 2, wingEave - 0.12, z, x1 - x0, 0.37, 0.16);
    box(aqua, (x0 + x1) / 2, wingEave + 0.06, z, x1 - x0 + 0.08, 0.075, 0.26);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const cover = new T.Mesh(
    geometry,
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
  );
  cover.name = "Curved standing seam roof";
  cover.castShadow = cover.receiveShadow = true;
  group.add(cover);
}

function corner(box: Part, cylinder: Part, low: boolean) {
  const { end: x, z, depth } = site.front;
  const top = frontHeight + 0.37;
  const ochre = "#dc904a";
  box(ice, x + 0.04, top / 2, z - depth / 2, 0.2, top, depth);
  box(concrete, x + 0.17, 0.54, z - depth / 2, 0.2, 1.08, depth);
  box(aqua, x + 0.59, 2.67, z - depth + 0.31, 1.19, 0.13, 1.55, 0, 0, -0.095);
  box(frame, x + 0.17, 1.15, z - depth + 0.31, 0.1, 2.3, 1.35);
  // Four vertically aligned reveals beside the corner screen.
  for (let level = 0; level < 4; level++) {
    const y = 2.5 + level * 3.4,
      cz = z - depth + 2.3;
    box(concrete, x + 0.15, y, cz, 0.07, 1.63, 1.49);
    box("#172d43", x + 0.19, y, cz, 0.05, 1.45, 1.28);
    box("#38566a", x + 0.225, y - 0.42, cz, 0.03, 0.39, 1.26);
    box(white, x + 0.25, y - 0.82, cz, 0.32, 0.1, 1.55);
    box(ochre, x + 0.42, y + 0.16, z - 0.39, 0.23, 0.81, 0.9);
  }
  box(frame, x + 0.16, top / 2, z - 0.58, 0.14, top, 1.25);
  const slats = low ? 26 : 48;
  for (let i = 0; i < slats; i++)
    box(white, x + 0.29, (top * (i + 0.5)) / slats, z - 0.58, 0.17, (top * 0.48) / slats, 1.4);
  box(ochre, x - 0.29, top + 0.13, z - 0.54, 2.23, 0.37, 1.97);
  box(ice, x + 0.045, top + 0.25, z - depth / 2 - 0.48, 0.2, 0.57, depth - 1.1);
  // Keep the corridor open below the short return linking the upper wings.
  const gap = z - depth - site.east.south;
  const link = site.east.south + gap / 2;
  box(ice, x - 3.8, 7.06, link, 5.65, 7.26, gap);
  box("#536068", x - 3.8, 10.76, link, 5.65, 0.14, gap);
  box(white, x - 0.98, 11.22, link, 0.18, 0.9, gap);
  box(white, x - 6.28, 11.22, link, 0.18, 0.9, gap);
  box(aqua, x - 5.91, 10.87, link, 0.53, 0.06, gap);
  for (const y of [5.55, 9.25]) {
    box(glass, x - 0.97, y, link, 0.09, 1.94, gap - 0.18);
    box(sill, x - 0.79, y + 1.18, link, 0.58, 0.2, gap);
  }

  // Low rooftop service enclosure and three strapped horizontal water tanks.
  box("#ac4344", x - 2.9, top + 0.67, z - 7.36, 2.18, 1.34, 1.75);
  box(aqua, x - 2.9, top + 1.38, z - 7.36, 2.86, 0.12, 2.39);
  box("#d6ded7", x - 2.9, top + 1.46, z - 6.89, 2.86, 0.05, 1.14);
  for (const [offset, inset] of [
    [2.65, 3.03],
    [1.03, 7.94],
    [7.97, 3.25],
  ]) {
    const cx = x - offset,
      cz = z - inset;
    const tank = (color: string, radius: number, length: number, shift: number) =>
      cylinder(color, cx, top + 0.89, cz + shift, radius * 2, length, radius * 2, 0, Math.PI / 2);
    tank("#bfcbd4", 0.63, 2.11, 0);
    for (const s of [-1, 1]) {
      tank("#e0e8ea", 0.59, 0.09, s * 1.06);
      tank("#768690", 0.647, 0.06, s * 0.72);
      box(frame, cx, top + 0.2, cz + s * 0.74, 1.18, 0.42, 0.12);
    }
    cylinder(frame, cx, top + 1.54, cz, 0.29, 0.08, 0.29);
  }
  box(frame, x - 5.6, top + 0.09, z - 4.58, 7.72, 0.09, 0.1);
  box(frame, x - 1.76, top + 0.09, z - 6.19, 0.09, 0.09, 3.3);
}
