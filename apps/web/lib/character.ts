export const haircuts = [
  "Side sweep",
  "Curtains",
  "Curls",
  "Ponytail",
  "Messy fringe",
  "High bun",
  "Bob",
  "Crew cut",
];
export const outfits = [
  "Varsity jacket",
  "Campus polo",
  "Hoodie",
  "Track jacket",
  "T-shirt",
  "SNSU uniform",
];
export const uniform = outfits.indexOf("SNSU uniform");
export const students = ["Male", "Female"];
export const studentFile = (student: number) =>
  student ? "/students/female.glb" : "/students/male.glb";
export const accessories = ["None", "Glasses", "Headphones", "Cap"];
export const builds = ["Classic", "Petite", "Tall", "Broad"];
export const skinColors = ["#ffdab6", "#f8ba8a", "#e49a66", "#c67e50", "#965631", "#66351f"];
export const hairColors = [
  "#231e2c",
  "#452a27",
  "#743c26",
  "#b85833",
  "#d69b56",
  "#433272",
  "#183c55",
];
export const fabrics = [
  "#067354",
  "#2364a7",
  "#c44a38",
  "#8652b5",
  "#ef9d23",
  "#20334b",
  "#ce4984",
];
export type Character = {
  student: number;
  personality: number;
  cut: number;
  hair: number;
  skin: number;
  outfit: number;
  color: number;
  accessory: number;
  build: number;
};
export const personalities = [
  {
    name: "Curious",
    line: "I love finding hidden corners of campus.",
    cut: 0,
    hair: 1,
    outfit: 0,
    color: 0,
    accessory: 0,
  },
  {
    name: "Outgoing",
    line: "I’m always the first to say hello.",
    cut: 2,
    hair: 0,
    outfit: 1,
    color: 4,
    accessory: 1,
  },
  {
    name: "Creative",
    line: "I see a story in every little detail.",
    cut: 5,
    hair: 3,
    outfit: 2,
    color: 3,
    accessory: 2,
  },
  {
    name: "Driven",
    line: "I’m ready for the next challenge.",
    cut: 4,
    hair: 0,
    outfit: 3,
    color: 2,
    accessory: 3,
  },
  {
    name: "Thoughtful",
    line: "I like to listen and think things through.",
    cut: 6,
    hair: 0,
    outfit: 0,
    color: 1,
    accessory: 1,
  },
  {
    name: "Easygoing",
    line: "I take my time and enjoy the walk.",
    cut: 1,
    hair: 2,
    outfit: 4,
    color: 5,
    accessory: 2,
  },
];
export function preset(personality: number, base?: Character): Character {
  const { cut, hair, outfit, color, accessory } = personalities[personality];
  const student = base?.student ?? 0;
  const official = !base || base.outfit === uniform;
  return {
    student,
    personality,
    cut: official ? (base?.cut ?? (student ? 3 : 0)) : cut,
    hair: official ? (base?.hair ?? student) : hair,
    outfit: official ? uniform : outfit,
    color,
    accessory: official ? (base?.accessory ?? 0) : accessory,
    skin: base?.skin ?? 1,
    build: base?.build ?? 0,
  };
}
const choices = {
  student: students,
  personality: personalities,
  cut: haircuts,
  hair: hairColors,
  skin: skinColors,
  outfit: outfits,
  color: fabrics,
  accessory: accessories,
  build: builds,
};
export function validCharacter(value: unknown): value is Character {
  return (
    !!value &&
    typeof value === "object" &&
    Object.entries(choices).every(([key, list]) => {
      const n = (value as Character)[key as keyof Character];
      return Number.isInteger(n) && n >= 0 && n < list.length;
    })
  );
}
export function restoreCharacter(value: unknown): Character | null {
  // Profiles from the original creator have the same style indices, without a student choice.
  if (!value || typeof value !== "object") return null;
  const migrated = { student: 0, ...value };
  return validCharacter(migrated) ? migrated : null;
}
export function randomLook(base: Character) {
  const next = { ...base };
  for (const key of ["cut", "hair", "outfit", "color", "accessory"] as const)
    next[key] = Math.floor(Math.random() * choices[key].length);
  return next;
}
export const proportions = [
  [1, 1],
  [0.94, 0.93],
  [0.97, 1.075],
  [1.12, 1.02],
];
