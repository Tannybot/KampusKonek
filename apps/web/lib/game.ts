import { create } from "zustand";
import { restoreCharacter, type Character } from "./character";
import layout from "@world/layout.json";
import { content, ids, isGuide, targets, type Content } from "./content";
import { aroundGuides, clear, distance, pointRoute, route, type Point } from "@world/navigation";
import { tryStamp, type Stamps } from "./passport";
import { walls } from "@/scene/obstacles";

export { ids, isGuide, targets };
export type Panel =
  | "map"
  | "menu"
  | "guides"
  | "missions"
  | "directory"
  | "settings"
  | "place"
  | "help"
  | "search"
  | null;
export type Quality = "Auto" | "Low" | "High";
export const at = (id: string) => layout.nodes[targets[id]];
const numbers = new Map(ids.filter((id) => !isGuide(id)).map((id, i) => [id, i + 1]));
export const planNumber = (id: string) => numbers.get(id) ?? 0;

export const inRange = (p: Point, id: string) =>
  !!at(id) && distance(at(id), p) < (isGuide(id) ? 2.65 : 1.8) && clear(p, at(id), walls, 0.05);
export function closest(p: Point) {
  let best: string | undefined;
  let limit = 2.65;
  for (const id of ids) {
    const d = distance(at(id), p);
    if (d < limit && inRange(p, id)) {
      limit = d;
      best = id;
    }
  }
  return best;
}
export function interact(expected?: string) {
  const { panel, ready, position } = read();
  if (panel || !ready) return;
  const id = closest(position);
  if (id && (!expected || expected === id)) {
    details(id);
    return true;
  }
  if (!id) notify("Move closer to a guide or campus stop.");
  return false;
}
export const travelTime = (units: number) => {
  const secs = Math.max(1, Math.ceil(units / 4.5));
  return secs < 60 ? secs + "s" : Math.floor(secs / 60) + "m " + (secs % 60) + "s";
};
export const input = {
  looking: false,
  keys: new Set<string>(),
  taps: new Set<string>(),
  stick: [0, 0],
  run: false,
  yaw: 0,
  pitch: 0.2,
  zoom: 5.05,
  reset: 0,
};
export function clearInput() {
  input.keys.clear();
  input.taps.clear();
  input.looking = false;
  input.stick = [0, 0];
  input.run = false;
}
export function resetCamera() {
  input.yaw = 0;
  input.pitch = 0.2;
  input.zoom = 5.05;
}
const storageKey = "kk-" + layout.id;
export type View = "walk" | "map" | "aerial";
type CameraCommand = "in" | "out" | "fit" | "align" | "rotate" | "focus" | "tilt";
interface Game {
  view: View;
  arrival: boolean;
  cameraRequest?: { command: CameraCommand; target?: string };
  labels: boolean;
  position: Point;
  yaw: number;
  panel: Panel;
  selected: string;
  content: Content;
  mission: string;
  visited: string[];
  holder: string;
  character: Character | null;
  editing: boolean;
  stamps: Stamps;
  saveFailed: boolean;
  destination: string;
  path: Point[];
  walking: boolean;
  flat: boolean;
  quality: Quality;
  showMarkers: boolean;
  toast: string;
  tone: "info" | "success" | "warning";
  unavailable: boolean;
  ready: boolean;
}
export const useGame = create<Game>(() => ({
  position: layout.spawn,
  yaw: 0,
  panel: null,
  selected: "ronie",
  labels: true,
  view: "map",
  arrival: true,
  content,
  mission: content.missions[0].id,
  visited: [],
  holder: "",
  character: null,
  editing: false,
  stamps: {},
  saveFailed: false,
  destination: "",
  path: [],
  walking: false,
  flat: false,
  quality: "Auto",
  showMarkers: true,
  toast: "",
  tone: "info",
  unavailable: false,
  ready: false,
}));
export const read = useGame.getState,
  change = useGame.setState;
export function save() {
  const { mission, visited, holder, character, stamps, quality, showMarkers, flat, unavailable } =
    read();
  try {
    localStorage.setItem(
      storageKey,
      JSON.stringify({
        mission,
        visited,
        holder,
        character,
        stamps,
        quality,
        showMarkers,
        flat: flat && !unavailable,
      }),
    );
    if (read().saveFailed) change({ saveFailed: false });
  } catch {
    change({ saveFailed: true });
  }
}
export function restore() {
  const mode = new URLSearchParams(location.search).get("view");
  change({ flat: mode === "2d", view: mode === "aerial" || mode === "walk" ? mode : "map" });
  try {
    const s = JSON.parse(localStorage.getItem(storageKey) || "{}");
    change({
      visited: Array.isArray(s.visited) ? s.visited.filter((id: string) => ids.includes(id)) : [],
      holder: typeof s.holder === "string" ? s.holder.trim().slice(0, 28) : "",
      character: restoreCharacter(s.character),
      stamps: Object.fromEntries(
        Object.entries(s.stamps ?? {}).filter(
          (entry): entry is [string, number] =>
            typeof entry[1] === "number" && entry[1] > 0 && entry[1] < 8.64e15,
        ),
      ),
      mission: typeof s.mission === "string" ? s.mission : "freshman",
      quality: ["Auto", "Low", "High"].includes(s.quality) ? s.quality : "Auto",
      showMarkers: s.showMarkers !== false,
      flat: mode === "2d" || (!mode && !!s.flat),
    });
  } catch {
    change({ saveFailed: true });
  }
}
export function trackMission(id: string) {
  if (read().mission === id) return;
  stop();
  change({ mission: id });
  save();
}
export function editCharacter() {
  clearInput();
  if (!read().destination) stop();
  change({ editing: true, walking: false, panel: null });
}
export function finishCharacter(character: Character, holder: string) {
  change({ character, holder: holder.trim().slice(0, 28), editing: false, ready: false });
  save();
}
export function answerChallenge(id: string, answer: string) {
  const { content, visited, stamps } = read();
  const mission = content.missions.find((m) => m.id === id);
  if (!mission) return false;
  const next = tryStamp(mission, answer, content, visited, stamps);
  if (next === stamps) return false;
  change({ stamps: next });
  save();
  return true;
}
let timer: ReturnType<typeof setTimeout>;
export function notify(toast: string, tone: Game["tone"] = "info") {
  clearTimeout(timer);
  change({ toast, tone });
  timer = setTimeout(() => change({ toast: "" }), 3400);
}
export function open(panel: Panel) {
  clearInput();
  change({ panel });
}
export function details(id: string) {
  const { visited, position, content, destination, panel, selected } = read();
  if (!at(id) || (panel === "place" && selected === id)) return;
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
        "success",
      );
    }
    if (destination === id) stop();
  }
  change({ selected: id });
  open("place");
}
let pendingRoute: AbortController | undefined;
export function stop() {
  pendingRoute?.abort();
  change({ destination: "", path: [], walking: false });
}
export function enterGate() {
  walkTo([layout.spawn[0], at("ronie")[1]]);
  if (read().walking)
    notify(
      window.matchMedia("(pointer: coarse)").matches
        ? "Tap the ground to walk · Swipe to look"
        : "Click the ground to walk · Drag to look",
    );
}
export function walkTo(point: Point) {
  const { position, flat, view, panel, ready } = read();
  if (panel || !ready || (!flat && view !== "walk")) return;
  if (distance(position, point) < 0.18) return stop();
  const path = aroundGuides(pointRoute(layout, position, point), layout.guides);
  if (path.length < 2) return notify("Choose open ground inside campus.", "warning");
  pendingRoute?.abort();
  change({ arrival: false, destination: "", path, walking: true, toast: "" });
}
export function cameraCommand(command: CameraCommand, target?: string) {
  change({ cameraRequest: { command, target } });
}
export function switchView(view: View | "2d") {
  if (view !== "2d" && read().unavailable) return;
  clearInput();
  const flat = view === "2d";
  if (!read().destination) stop();
  const current = read();
  const needsCanvas = !flat && (current.flat || (current.view === "walk") !== (view === "walk"));
  change({
    view: flat ? "walk" : view,
    flat,
    panel: null,
    ready: !needsCanvas,
    walking: current.walking && (flat || view === "walk"),
    cameraRequest: undefined,
  });
  const url = new URL(location.href);
  if (url.searchParams.get("focus") === "right-side") url.searchParams.delete("focus");
  if (view === "map") url.searchParams.delete("view");
  else url.searchParams.set("view", view);
  history.replaceState(null, "", url);
  save();
}
export function locate(id: string) {
  if (read().unavailable) {
    open("map");
    return;
  }
  switchView("map");
  cameraCommand("focus", id);
}
export const campusRoute = (position: Point, id: string) =>
  aroundGuides(route(layout, position, id), layout.guides, id);
export function navigate(id: string, walking = false) {
  const { position } = read();
  if (inRange(position, id)) {
    details(id);
    return;
  }
  const path = campusRoute(position, id);
  if (!path.length) {
    open(null);
    notify("Move closer to a path to start navigation.", "warning");
    return;
  }
  if (!read().flat && read().view !== "walk") {
    if (walking) switchView("walk");
    else cameraCommand("fit");
  }
  change({ destination: id, path, walking });
  open(null);
  // A network response must never rewind a player already in motion.
  pendingRoute?.abort();
  const controller = new AbortController(),
    timeout = setTimeout(() => controller.abort(), 2400);
  pendingRoute = controller;
  fetch("/campus-api/route", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: controller.signal,
    body: JSON.stringify({ origin: position, destination: id }),
  })
    .then(async (res) => {
      if (!res.ok || read().path !== path) return;
      const data = await res.json();
      const points: Point[] = data?.path;
      if (
        read().path !== path ||
        data?.layout !== layout.id ||
        !Array.isArray(points) ||
        points.length < 2 ||
        !points.every((p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)) ||
        distance(points[0], position) > 0.01 ||
        distance(points.at(-1)!, at(id)) > 0.01
      )
        return;
      const adjusted = aroundGuides(points, layout.guides, id);
      if (adjusted.length > 1) change({ path: adjusted });
    })
    .catch(() => {})
    .finally(() => {
      clearTimeout(timeout);
      if (pendingRoute === controller) pendingRoute = undefined;
    });
}
export function respawn() {
  input.reset++;
  resetCamera();
  stop();
  change({ arrival: true, position: layout.spawn, yaw: 0 });
  if (!read().flat && read().view !== "walk") cameraCommand("focus", "entrance");
  open(null);
}
export function active(game: Pick<Game, "content" | "mission" | "visited">) {
  const mission =
    game.content.missions.find((m) => m.id === game.mission) ?? game.content.missions[0];
  const remaining = mission.steps.filter((id) => !game.visited.includes(id));
  const next = game.content.places.find((p) => p.id === remaining[0]);
  return { mission, remaining, next };
}
