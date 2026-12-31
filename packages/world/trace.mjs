// Coordinates traced on the supplied SNSU plan, x right, y down. All dimensions
// below are image pixels. Use a single conversion for SVG, Three, Rapier and A*.
import { writeFileSync } from "node:fs";
const point = ([x, y]) => [(x - 202) / 4, (y - 308) / 4];
const rect = ([l, t, r, b]) => [...point([(l + r) / 2, (t + b) / 2]), (r - l) / 4, (b - t) / 4];
const buildings = [],
  nodes = [],
  edges = [],
  targets = {},
  paths = [],
  guides = [];
const index = new Map();
function node(p) {
  const key = p.join(",");
  if (!index.has(key)) index.set(key, nodes.push(point(p)) - 1);
  return index.get(key);
}
function line(...points) {
  for (let j = 1; j < points.length; j++) edges.push([node(points[j - 1]), node(points[j])]);
}
function row(y, ...xs) {
  line(...xs.map((x) => [x, y]));
}
function col(x, ...ys) {
  line(...ys.map((y) => [x, y]));
}
// Face 0 faces down the plan, 1 right, -1 left, 2 up. Heights are art direction.
function block(id, label, bounds, face = 0, floors = 1, kind = "wing") {
  buildings.push({ id, label, rect: rect(bounds), face, floors, kind });
}
function paving(...bounds) {
  paths.push(rect(bounds));
}
function stop(id, x, y) {
  if (!index.has([x, y].join(","))) throw Error("Unconnected stop " + id);
  targets[id] = node([x, y]);
}
function guide(id, x, y) {
  stop(id, x, y);
  guides.push({ id, at: point([x, y]) });
}

// Street frontage and the two Student Center wings. The crossed rectangle
// between the stair symbols is kept closed to through routes.
for (const [i, [l, r]] of [
  [16, 47],
  [47, 78],
  [78, 108],
  [108, 139],
  [139, 172],
  [230, 261],
  [261, 291],
  [291, 322],
  [322, 352],
  [352, 383],
  [383, 402],
].entries())
  block("front-" + i, "", [l, 564, r, 602], 2, 1, "space");
block("corner", "", [1, 574, 16, 602], 2, 1, "space");
block("student-west", "Student Center", [66, 521, 169, 555], 0, 2, "student");
block("student-east", "Student Center", [240, 521, 318, 555], 0, 2, "student");
block("central-cross", "", [188, 534, 217, 555], 0, 1, "cross");
block("east-stair", "", [321, 519, 330, 555], 0, 1, "space");
block("paint", "", [331, 518, 361, 537], -1);
block("print", "", [331, 537, 367, 555], -1);
block("maintenance", "Maintenance", [331, 465, 361, 518], -1);
for (let i = 0; i < 6; i++)
  block("east-" + i, "", [362, 442 + 19 * i, 382 + 3 * i, 461 + 19 * i], -1, 1, "space");
block("east-store", "", [332, 439, 360, 460], -1, 1, "space");
block("parking-east", "", [352, 377, 377, 427], -1, 1, "utility");
// Computer laboratories and administrative row.
for (let i = 0; i < 3; i++)
  block(
    "lab-" + (i + 1),
    "Computer Lab " + (i + 1),
    [66 + 36 * i, 481, 102 + 36 * i, 511],
    2,
    2,
    "lab",
  );
block("lab-core", "", [174, 481, 190, 511], 2, 2, "utility");
block("hrd", "HRD", [190, 481, 207, 511], 2, 2);
block("accounts", "", [207, 481, 241, 511], 2, 2);
block("registrar", "Registrar Office", [241, 481, 321, 511], 2, 2, "office");
block("office", "Management President Office", [12, 311, 62, 378], 1, 2, "office");
block("admin-core", "", [19, 378, 52, 403], 1);
block("finance", "Finance", [19, 403, 52, 424], 1);
block("cashier", "Cashier", [19, 424, 52, 456], 1);
block("admin-small", "", [19, 456, 52, 475], 1);
block("guidance", "Guidance", [21, 475, 51, 490], 1);
block("supply", "Supply", [21, 490, 51, 504], 1);
block("admin-south", "", [21, 504, 51, 546], 1);
block("south-core", "", [1, 521, 18, 553], 1, 1, "utility");
// Inside the central court, keep the striped parking and the lower storage row distinct.
block("west-bay", "", [86, 318, 109, 342], 1);
block("west-rooms", "", [86, 342, 105, 467], 1);
block("court-services", "", [109, 318, 172, 342], 0);
block("court-core", "", [200, 318, 220, 342], 0);
block("court-north", "", [220, 318, 310, 342], 0, 2);
block("gate-office", "", [346, 319, 362, 343], -1);
block("utility", "", [114, 444, 131, 467], 2, 1, "utility");
block("storage", "Storage", [131, 444, 166, 467], 2);
block("stock", "Stock room", [166, 444, 199, 467], 2);
block("conference", "Conference room", [199, 444, 240, 467], 2);
// Library and medical row.
block("canteen", "Canteen", [4, 241, 95, 294], 0, 1, "food");
block("hm", "HM", [95, 241, 128, 294], 0, 2);
block("bsc", "BSC", [128, 241, 145, 267], 1, 1, "blue");
block("service-stair", "", [128, 267, 145, 294], 1, 1, "utility");
block("library", "College Library", [157, 148, 211, 294], 0, 3, "library");
block("library-core", "", [211, 238, 229, 294], 0, 1, "utility");
block("clinic", "Medical Clinic", [229, 238, 262, 294], 0, 1, "clinic");
block("clinic-side", "", [262, 238, 292, 294], 0, 1);
block("testing", "Testing room", [292, 238, 320, 266], 0, 1);
block("sac-core", "", [292, 266, 320, 294], 0, 1, "utility");
block("sac", "SAC", [320, 238, 358, 294], 0, 2);
block("garage", "Garage", [211, 191, 357, 238], 2, 1, "garage");
block("garage-end", "", [357, 215, 359, 238], 1, 1, "utility");
// Northern teaching and laboratory blocks.
block("housekeeping", "Housekeeping", [14, 200, 57, 226], 1);
block("cott", "", [14, 226, 57, 241], 1);
block("west-core", "", [69, 202, 94, 232], -1, 1, "utility");
block("electrical", "Electrical Engineering Laboratory", [15, 45, 57, 185], 1, 2, "lab");
block("faculty", "Faculty", [20, 17, 57, 45], 1, 2, "office");
block("farm", "Farm RO", [69, 4, 145, 84], 0, 1);
block("kitchen", "Cold kitchen", [69, 90, 95, 130], -1, 1, "food");
block("kitchen-store", "", [69, 130, 95, 154], -1, 1, "utility");
block("hot", "Hot kitchen", [95, 90, 145, 154], 1, 1, "food");
block("cot21", "Electrical", [69, 154, 108, 184], 0);
block("cot22", "Electrical", [115, 154, 145, 184], 0);
block("auto", "Automotive Technology Laboratory", [157, 13, 311, 72], -1, 2, "lab");
block("dd", "DD", [311, 17, 326, 72], 1);
block("auto-west", "Automotive Technology Laboratory", [157, 72, 202, 127], -1, 2, "lab");
block("auto-store", "", [157, 127, 193, 148], -1, 1, "utility");
block("auto-main", "", [202, 72, 300, 117], 0, 1, "lab");
block("tools", "Tool room", [193, 117, 230, 148], 0, 1);
block("auto-south", "", [230, 117, 300, 148], 0);
block("dd-tech", "DD Tech. Room", [300, 72, 337, 130], 1);
block("auto-east", "", [300, 130, 340, 148], 1, 1, "utility");
block("drawing-core", "", [211, 148, 224, 182], 0, 1, "utility");
for (let i = 0; i < 6; i++)
  block(
    "drawing-" + (i + 1),
    i === 3 ? "COT-03" : "",
    [224 + 21 * i, 148, 245 + 21 * i, 182],
    0,
    1,
    "lab",
  );

// Paving follows white circulation areas on the scan. The curb and street
// on the right follow the taper of the site.
for (const area of [
  [186, 559, 218, 610],
  [5, 555, 401, 564],
  [169, 516, 240, 555],
  [51, 511, 329, 521],
  [52, 378, 66, 555],
  [62, 310, 86, 470],
  [60, 468, 329, 481],
  [109, 342, 322, 444],
  [105, 435, 114, 468],
  [240, 420, 320, 467],
  [321, 356, 331, 518],
  [300, 343, 382, 367], // carry the paving to the slanted curb at Exit Gate 2
  [310, 311, 346, 352],
  [4, 294, 368, 311],
  [57, 10, 69, 241],
  [56, 185, 146, 202],
  [58, 194, 145, 241],
  [145, 42, 157, 294],
  [62, 84, 151, 90],
  [211, 182, 358, 191],
  [357, 188, 362, 302],
  [358, 240, 367, 302],
  [357, 182, 362, 191],
  [350, 148, 358, 184],
  [340, 97, 352, 150],
  [352, 140, 356, 153],
])
  paving(...area);

// Navigation intersections in the open corridors, with spurs at virtual
// approach points. Never use an office centroid as a walking target.
col(202, 605, 595, 575, 559);
row(575, 194, 202);
row(559, 59, 116, 178, 202, 228, 276);
for (const x of [178, 228]) col(x, 559, 528, 516);
row(528, 178, 228);
row(516, 59, 178, 228, 325);
col(325, 516, 499, 474, 353);
row(474, 59, 74, 84, 120, 156, 196, 262, 286, 325);
col(59, 559, 516, 500, 482, 474, 439, 413, 387);
row(387, 59, 74);
col(74, 474, 387, 353, 302);
row(353, 74, 68);
row(353, 118, 180, 188, 202, 255, 286, 325, 352, 371);
col(188, 302, 353);
col(325, 302, 353);
row(431, 118, 180, 202, 218, 286);
col(118, 353, 392, 431);
col(180, 431, 437);
col(218, 431, 437);
col(286, 353, 392, 431, 474);
row(392, 118, 202, 286);
col(202, 353, 392, 431);

row(302, 49, 74, 111, 151, 184, 188, 202, 245, 275, 304, 325, 340, 352);
col(151, 302, 254, 193, 120, 87, 58);
row(193, 63, 88, 130, 151);
col(63, 234, 214, 193, 110, 87, 31);
row(87, 63, 151);
line([352, 302], [363, 302], [366, 272], [363, 240], [362, 214], [359, 187], [338, 187]);
row(187, 274, 298, 338);
line([359, 187], [354, 149], [345, 105]);
// Return paths from the narrow margins behind the two left-hand blocks.
// They are dead ends, so a tour never cuts behind either block.
line([49, 302], [8, 302], [8, 384], [14, 384], [14, 518]);
line([63, 193], [10, 193], [10, 12], [18, 12]);
stop("entrance", 202, 605);
guide("ronie", 194, 575);
// Short spurs keep the seven guides beside the main walking routes.
line([74, 474], [77, 468]);
guide("bob", 77, 468);
line([262, 474], [267, 466]);
guide("alexander", 267, 466);
line([184, 302], [171, 308]);
guide("shane", 171, 308);
col(255, 353, 362);
guide("mj-luis", 255, 362);
line([49, 302], [43, 307]);
guide("cloed", 43, 307);
line([130, 193], [137, 202]);
guide("kenn", 137, 202);
stop("student-west", 116, 559);
stop("student-east", 276, 559);
stop("registrar", 286, 474);
stop("lab-1", 84, 474);
stop("lab-2", 120, 474);
stop("lab-3", 156, 474);
stop("hrd", 196, 474);
stop("cashier", 59, 439);
stop("finance", 59, 413);
stop("guidance", 59, 482);
stop("supply", 59, 500);
stop("office", 68, 353);
stop("conference", 218, 437);
stop("stock", 180, 437);
stop("exit", 371, 353);

stop("canteen", 49, 302);
stop("hm", 111, 302);
stop("bsc", 151, 254);
stop("library", 184, 302);
stop("clinic", 245, 302);
stop("sac", 340, 302);
stop("garage", 274, 187);
stop("cot03", 298, 187);
stop("dd-tech", 345, 105);
stop("housekeeping", 63, 214);
stop("electrical", 63, 110);
stop("faculty", 63, 31);
stop("kitchen", 63, 87);
stop("hot", 151, 120);
stop("cot21", 88, 193);
stop("cot22", 130, 193);
stop("auto", 151, 58);

// Decorative props, kept clear of the walk graph. Their positions aren't
// survey data. Space numbers and ambiguous small labels stay unassigned.
function props(size, points) {
  return { size, points: points.map(point) };
}
const layout = {
  id: "snsu-main-plan-v1",
  verified: false,
  contentId: 3,
  source: {
    width: 411,
    height: 614,
    origin: [202, 308],
    pixelsPerUnit: 4,
    scaleKnown: false,
    northKnown: false,
  },
  spawn: point([202, 595]),
  bounds: [...point([2, 4]), ...point([402, 608])],
  outline: [
    [6, 4],
    [344, 13],
    [402, 565],
    [402, 608],
    [2, 608],
    [4, 295],
  ].map(point),
  street: [
    [344, 13],
    [402, 565],
  ].map(point),
  parking: [rect([119, 371, 270, 421]), rect([298, 369, 322, 457])],
  props: {
    palms: props(
      [0.42, 0.42],
      [
        [183, 590],
        [221, 590],
        [181, 568],
        [223, 568],
        [112, 358],
        [311, 359],
        [112, 425],
        [312, 425],
        [287, 316],
        [36, 297],
      ],
    ),
    trees: props(
      [0.44, 0.44],
      [
        [178, 580],
        [226, 577],
        [113, 369],
        [294, 413],
        [296, 383],
        [114, 414],
        [278, 346],
        [266, 439],
        [320, 326],
        [69, 330],
        [133, 217],
        [80, 237],
      ],
    ),
    posts: props(
      [0.2, 0.2],
      [
        [185, 585],
        [219, 585],
        [185, 569],
        [219, 569],
        [101, 472],
        [303, 471],
        [114, 362],
        [307, 361],
        [123, 425],
        [272, 425],
        [165, 297],
        [204, 297],
      ],
    ),
    benches: props(
      [0.66, 2.14],
      [
        [180, 592],
        [224, 592],
        [111, 385],
        [294, 393],
        [274, 406],
        [112, 403],
      ],
    ),
  },
  buildings,
  paths,
  guides,
  nodes,
  edges,
  targets,
};
writeFileSync(new URL("layout.json", import.meta.url), JSON.stringify(layout, null, 2) + "\n");
