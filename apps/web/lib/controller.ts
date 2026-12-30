import layout from "@world/layout.json";
import { clear, distance, inside, onSite, route, type Point } from "@world/navigation";
import {
  at,
  change,
  clearInput,
  closest,
  details,
  input,
  inRange,
  isGuide,
  open,
  read,
  resetCamera,
  stop,
} from "./game";
import { obstacles } from "../scene/obstacles";

export const actor = { x: layout.spawn[0], z: layout.spawn[1], angle: 0, speed: 0 };
type Physics = { move: (p: Point, dx: number, dz: number) => Point; dispose: () => void };
async function physics(): Promise<Physics> {
  const R = (await import("@dimforge/rapier2d-compat")).default;
  await R.init();
  const world = new R.World({ x: 0, y: 0 });
  for (const [x, z, w, d] of obstacles)
    world.createCollider(R.ColliderDesc.cuboid(w / 2, d / 2).setTranslation(x, z));
  const player = world.createCollider(R.ColliderDesc.ball(0.27).setTranslation(actor.x, actor.z));
  const controller = world.createCharacterController(0.02);
  world.step();
  return {
    move: ([x, z], dx, dz) => {
      player.setTranslation({ x, y: z });
      world.step();
      controller.computeColliderMovement(player, { x: dx, y: dz });
      const move = controller.computedMovement();
      return [x + move.x, z + move.y];
    },
    dispose: () => world.free(),
  };
}
const keymap = {
  m: "map",
  p: "missions",
  i: "directory",
  "/": "search",
  Escape: "settings",
  "?": "help",
} as const;
export function controls(flat: boolean) {
  let last = performance.now(),
    published = 0,
    frame = 0,
    reset = input.reset,
    world: Physics | undefined,
    cancelled = false;
  if (!flat)
    physics()
      .then((w) => {
        if (cancelled) w.dispose();
        else world = w;
      })
      .catch(() => {
        /* keep planar collisions */
      });
  const down = (e: KeyboardEvent) => {
    if (
      e.defaultPrevented ||
      e.metaKey ||
      e.ctrlKey ||
      e.altKey ||
      read().panel ||
      e
        .composedPath()
        .some((node) => node instanceof Element && node.getAttribute("role") === "dialog")
    )
      return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k in keymap && !e.repeat) {
      e.preventDefault();
      open(keymap[k as keyof typeof keymap]);
      return;
    }
    if (k === "e" && !e.repeat) {
      const id = closest(read().position);
      if (id) details(id);
    }
    if (k === "r") resetCamera();
    if (["ArrowUp", "ArrowLeft", "ArrowRight", "ArrowDown"].includes(k)) e.preventDefault();
    input.keys.add(k);
  };
  const up = (e: KeyboardEvent) =>
    input.keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
  const blur = () => {
    clearInput();
    actor.speed = 0;
  };
  window.addEventListener("keydown", down);
  window.addEventListener("keyup", up);
  window.addEventListener("blur", blur);
  let previous: Point = read().position;
  function tick(now: number) {
    frame = requestAnimationFrame(tick);
    const dt = Math.min(0.08, (now - last) / 1000);
    last = now;
    if (input.reset !== reset) {
      reset = input.reset;
      actor.x = layout.spawn[0];
      actor.z = layout.spawn[1];
      actor.angle = 0;
    }
    const g = read();
    if (g.panel || document.hidden || !g.ready) {
      actor.speed = 0;
      return;
    }
    const held = (k: string) => Number(input.keys.has(k));
    if (!flat) input.yaw += (held("ArrowRight") - held("ArrowLeft")) * dt * 2.1;
    const yaw = flat ? 0 : input.yaw;
    const strafe =
      held("d") - held("a") + input.stick[0] + (flat ? held("ArrowRight") - held("ArrowLeft") : 0);
    const forward = held("w") - held("s") + held("ArrowUp") - held("ArrowDown") - input.stick[1];
    let dx = Math.cos(yaw) * strafe + Math.sin(yaw) * forward,
      dz = Math.sin(yaw) * strafe - Math.cos(yaw) * forward;
    let speed = input.run || held("Shift") ? 5.9 : 3.15;
    const p = [actor.x, actor.z];
    if (g.walking) {
      if (Math.hypot(dx, dz) > 0.06) change({ walking: false });
      else if (g.path.length > 1) {
        const next = g.path[1],
          len = distance(p, next);
        if (len < 0.002) change({ path: [p, ...g.path.slice(2)] });
        else {
          dx = (next[0] - p[0]) / len;
          dz = (next[1] - p[1]) / len;
          speed = Math.min(4.5, len / Math.max(dt, 0.001));
          if (!flat) {
            const a = Math.atan2(dx, -dz) - input.yaw;
            input.yaw += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(dt * 5, 1);
          }
        }
      }
    }
    const mult = (speed * dt) / Math.max(1, Math.hypot(dx, dz));
    let dest = p;
    if (Math.hypot(dx, dz) > 0.035) {
      const a = -Math.atan2(dx, -dz) - actor.angle;
      actor.angle += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(dt * 16, 1);
      const blocks = obstacles;
      if (g.walking && Math.hypot(strafe, forward) < 0.06) {
        // A* has already checked these straight segments, including diagonal corners.
        dest = [p[0] + dx * mult, p[1] + dz * mult];
      } else if (world) dest = world.move(p, dx * mult, dz * mult);
      else {
        dest = [...p];
        for (const i of [0, 1]) {
          const q = [...dest];
          q[i] += (i ? dz : dx) * mult;
          if (!blocks.some((b) => inside(q, b, 0.29))) dest = q;
        }
      }
      const [left, top, right, bottom] = layout.bounds;
      const nextX = Math.max(left + 0.4, Math.min(right - 0.4, dest[0]));
      const nextZ = Math.max(top + 0.4, Math.min(bottom - 0.4, dest[1]));
      if (onSite(layout, [nextX, nextZ])) {
        actor.x = nextX;
        actor.z = nextZ;
      } else if (
        onSite(layout, [actor.x, nextZ]) &&
        !blocks.some((b) => inside([actor.x, nextZ], b, 0.27))
      )
        actor.z = nextZ;
      else if (
        onSite(layout, [nextX, actor.z]) &&
        !blocks.some((b) => inside([nextX, actor.z], b, 0.27))
      )
        actor.x = nextX;
    }
    const pos = [actor.x, actor.z];
    actor.speed = distance(pos, p) / Math.max(dt, 0.001);
    if (now - published > 48 && (distance(g.position, pos) > 0.002 || g.yaw !== yaw)) {
      published = now;
      change({ position: pos, yaw });
      if (g.destination) {
        if (
          inRange(pos, g.destination) &&
          distance(pos, at(g.destination)) < (isGuide(g.destination) ? 1.8 : 1.13)
        ) {
          stop();
          if (g.walking) details(g.destination);
        } else if (g.walking) change({ path: [pos, ...read().path.slice(1)] });
        else if (distance(previous, pos) > 0.36 || !clear(pos, g.path[1] ?? pos, obstacles, 0.25)) {
          previous = pos;
          change({ path: route(layout, pos, g.destination) });
        }
      }
    }
  }
  frame = requestAnimationFrame(tick);
  return () => {
    cancelled = true;
    world?.dispose();
    blur();
    cancelAnimationFrame(frame);
    window.removeEventListener("keydown", down);
    window.removeEventListener("keyup", up);
    window.removeEventListener("blur", blur);
  };
}
