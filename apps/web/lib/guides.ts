import { preset, type Character } from "./character";

// Match each 3D guide to the supplied portrait. All wear the campus polo.
type Guide = { character: Character; tint: string };
function guide(
  tint: string,
  personality: number,
  cut: number,
  hair: number,
  skin: number,
  build: number,
  accessory = 0,
): Guide {
  return {
    tint,
    character: { ...preset(personality), cut, hair, skin, build, accessory, outfit: 1, color: 0 },
  };
}
export const looks: Record<string, Guide> = {
  shane: guide("#e8d9ff", 1, 4, 0, 2, 3),
  ronie: guide("#ffe6a8", 1, 2, 0, 2, 0, 1),
  kenn: guide("#c2eff1", 0, 1, 2, 1, 2),
  cloed: guide("#ffdaea", 4, 0, 0, 1, 1, 1),
  bob: guide("#c9e5ff", 3, 7, 0, 2, 2),
  "mj-luis": guide("#ffddbf", 2, 0, 1, 2, 0),
  alexander: guide("#bcebdc", 5, 4, 0, 2, 3),
};

// Roster order follows the supplied sheet. The lab stop keeps its saved route ID.
export const guideOrder = ["shane", "ronie", "kenn", "cloed", "bob", "mj-luis", "alexander"];
export const portraitSource = (id: string) => `/guides/${id === "bob" ? "ace" : id}.webp`;
