import seed from "@world/content.json";
import articles from "@world/handbook.json";
import layout from "@world/layout.json";

type Place = (typeof seed.places)[number];
export type Content = typeof seed & { articles: Place[] };
export type PublishedContent = Content & { revision: number };
export const content: Content = { ...seed, articles };

export const targets = layout.targets as Record<string, number>;
export const ids = Object.keys(targets);
const topics = articles.map((a) => a.id);
const guides = new Set(layout.guides.map(({ id }) => id));
export const isGuide = (id: string) => guides.has(id);

function validListings(items: Place[], expected: string[]) {
  if (!Array.isArray(items) || items.length !== expected.length) return false;
  const missing = new Set(expected);
  return items.every(
    (item) =>
      missing.delete(item?.id) &&
      [item.name, item.category, item.description, item.detail].every(
        (s) => typeof s === "string",
      ) &&
      (item.url === undefined || typeof item.url === "string"),
  );
}

function validMissions(missions: Content["missions"]) {
  if (!Array.isArray(missions) || !missions.length) return false;
  const used = new Set([...ids, ...topics]);
  for (const mission of missions) {
    if (!mission || used.has(mission.id)) return false;
    const { id, name, badge, steps } = mission;
    if (
      ![id, name, badge].every((s) => typeof s === "string") ||
      !Array.isArray(steps) ||
      !steps.length ||
      new Set(steps).size !== steps.length ||
      !steps.every((step) => typeof step === "string" && Object.hasOwn(targets, step))
    )
      return false;
    used.add(id);
  }
  return true;
}

// Both clients need complete listings and valid mission references before
// replacing the offline directory or an editor's working copy.
export function parseContent(value: unknown): PublishedContent {
  const data = value as PublishedContent;
  if (
    !Number.isInteger(data?.revision) ||
    data.revision < 1 ||
    !validListings(data.places, ids) ||
    !validListings(data.articles, topics) ||
    !validMissions(data.missions)
  )
    throw new Error("Incompatible campus content");
  return data;
}
