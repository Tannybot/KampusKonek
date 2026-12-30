import { create } from "zustand";
import layout from "@world/layout.json";
import seed from "@world/content.json";
import articles from "@world/handbook.json";
import { clear, distance, route, type Point } from "@world/navigation";

const content = { ...seed, articles };
export type Place = (typeof content.places)[number];
export type Content = typeof content;
export type Panel =
  | "map"
  | "missions"
  | "directory"
  | "settings"
  | "place"
  | "help"
  | "search"
  | null;
export type Quality = "Auto" | "Low" | "High";
export const targets = layout.targets as Record<string, number>;
export const at = (id: string) => layout.nodes[targets[id]];
export const ids = Object.keys(targets);
const walls = layout.buildings.map((b) => b.rect);
export const inRange = (p: Point, id: string) =>
  distance(at(id), p) < (isGuide(id) ? 2.65 : 1.8) && clear(p, at(id), walls, 0.05);
export const closest = (p: Point) =>
  ids.filter((id) => inRange(p, id)).sort((a, b) => distance(at(a), p) - distance(at(b), p))[0];
export const planNumber = (id: string) => ids.filter((k) => !isGuide(k)).indexOf(id) + 1;
export const travelTime = (units: number) => {
  const secs = Math.max(1, Math.ceil(units / 4.5));
  return secs < 60 ? secs + "s" : Math.floor(secs / 60) + "m " + (secs % 60) + "s";
};
export const isGuide = (id: string) => layout.guides.some((g) => g.id === id);
export const input = {
  keys: new Set<string>(),
  stick: [0, 0],
  run: false,
  yaw: 0,
  pitch: 0.04,
  zoom: 5.05,
  reset: 0,
};
export function clearInput() {
  input.keys.clear();
  input.stick = [0, 0];
  input.run = false;
}
export function resetCamera() {
  input.yaw = 0;
  input.pitch = 0.04;
  input.zoom = 5.05;
}
export const storageKey = "kk-" + layout.id;
export interface Game {
  position: Point;
  yaw: number;
  panel: Panel;
  selected: string;
  content: Content;
  mission: string;
  visited: string[];
  destination: string;
  path: Point[];
  walking: boolean;
  flat: boolean;
  quality: Quality;
  showMarkers: boolean;
  toast: string;
  unavailable: boolean;
  ready: boolean;
}
export const useGame = create<Game>(() => ({
  position: layout.spawn,
  yaw: 0,
  panel: null,
  selected: "maya",
  content,
  mission: content.missions[0].id,
  visited: [],
  destination: "",
  path: [],
  walking: false,
  flat: false,
  quality: "Auto",
  showMarkers: true,
  toast: "",
  unavailable: false,
  ready: false,
}));
export const read = useGame.getState,
  change = useGame.setState;
export function save() {
  const { mission, visited, quality, showMarkers, flat, unavailable } = read();
  try {
    localStorage.setItem(
      storageKey,
      JSON.stringify({ mission, visited, quality, showMarkers, flat: flat && !unavailable }),
    );
  } catch {}
}
export function restore() {
  try {
    const s = JSON.parse(localStorage.getItem(storageKey) || "{}");
    change({
      visited: Array.isArray(s.visited) ? s.visited.filter((id: string) => ids.includes(id)) : [],
      mission: typeof s.mission === "string" ? s.mission : "freshman",
      quality: ["Auto", "Low", "High"].includes(s.quality) ? s.quality : "Auto",
      showMarkers: s.showMarkers !== false,
      flat: !!s.flat || new URLSearchParams(location.search).get("view") === "2d",
    });
  } catch {}
}
let timer: ReturnType<typeof setTimeout>;
export function notify(toast: string) {
  clearTimeout(timer);
  change({ toast });
  timer = setTimeout(() => change({ toast: "" }), 3400);
}
export function open(panel: Panel) {
  clearInput();
  change({ panel });
}
export function details(id: string) {
  const { visited, position, content, destination } = read();
  if (inRange(position, id)) {
    if (!visited.includes(id)) {
      const next = [...visited, id];
      const earned = content.missions.find(
        (m) => m.steps.includes(id) && m.steps.every((s) => next.includes(s)),
      );
      change({ visited: next });
      save();
      notify(
        earned
          ? "Badge earned · " + earned.badge
          : "Discovered · " + content.places.find((p) => p.id === id)?.name,
      );
    }
    if (destination === id) stop();
  }
  change({ selected: id });
  open("place");
}
export function stop() {
  change({ destination: "", path: [], walking: false });
}
export function navigate(id: string, walking = false) {
  const { position } = read();
  if (inRange(position, id)) {
    details(id);
    return;
  }
  const path = route(layout, position, id);
  if (!path.length) {
    open(null);
    notify("Move closer to a path to start navigation.");
    return;
  }
  change({ destination: id, path, walking });
  open(null);
  // A network response must never rewind a player already in motion.
  const controller = new AbortController(),
    timeout = setTimeout(() => controller.abort(), 2400);
  fetch("/campus-api/route", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: controller.signal,
    body: JSON.stringify({ origin: position, destination: id }),
  })
    .then(async (res) => {
      if (!res.ok) return;
      const data = await res.json();
      if (read().path === path && data.layout === layout.id && data.path.length > 1)
        change({ path: data.path });
    })
    .catch(() => {})
    .finally(() => clearTimeout(timeout));
}
export function respawn() {
  input.reset++;
  resetCamera();
  stop();
  change({ position: layout.spawn, yaw: 0 });
  open(null);
}
export function active(game: Game) {
  const mission =
    game.content.missions.find((m) => m.id === game.mission) ?? game.content.missions[0];
  const remaining = mission.steps.filter((id) => !game.visited.includes(id));
  const next = game.content.places.find((p) => p.id === remaining[0]);
  return { mission, remaining, next };
}
