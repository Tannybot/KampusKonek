import layout from "@world/layout.json";
import { clear, distance, inside, onSite, slidePastGuides, type Point } from "@world/navigation";
import {
  at,
  campusRoute,
  change,
  clearInput,
  interact,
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

export const actor = {
  x: layout.spawn[0],
  z: layout.spawn[1],
  angle: 0,
  turn: 0,
  speed: 0,
  travel: 0,
};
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
// Rescale each stick beyond its resting dead zone, retaining analog walk speeds.
export function stick(x = 0, y = 0, deadZone = 0.16) {
  const size = Math.hypot(x, y);
  if (size <= deadZone) return [0, 0];
  const scale = Math.min(1, (size - deadZone) / (1 - deadZone)) / size;
  return [x * scale, y * scale];
}
function gamepad() {
  try {
    return Array.from(navigator.getGamepads?.() ?? []).find(
      (p) => p?.connected && p.mapping === "standard",
    );
  } catch {
    // Embedded browsers may deny gamepad access.
    return null;
  }
}
const blend = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);
const shortest = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export function controls(flat: boolean) {
  [actor.x, actor.z] = read().position;
  if (read().arrival) actor.angle = 0;
  const movingView = flat || read().view === "walk";
  let last = performance.now(),
    published = 0,
    frame = 0,
    reset = input.reset,
    world: Physics | undefined,
    cancelled = false,
    vx = 0,
    vz = 0,
    cruise = 0,
    pressed = movingView && !!gamepad()?.buttons[0]?.pressed;
  if (!flat && movingView)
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
      e.isComposing ||
      e.repeat ||
      read().panel ||
      e
        .composedPath()
        .some(
          (node) =>
            node instanceof Element &&
            node.matches(
              'input, textarea, select, [contenteditable=true], [role="dialog"]:not([inert])',
            ),
        )
    )
      return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k === "Escape" && read().walking) {
      e.preventDefault();
      if (read().destination) change({ walking: false });
      else stop();
      return;
    }
    if (Object.hasOwn(keymap, k)) {
      e.preventDefault();
      open(keymap[k as keyof typeof keymap]);
      return;
    }
    if (!read().flat && read().view !== "walk") {
      if (k === "r") change({ cameraRequest: { command: "fit" } });
      return;
    }
    if (k === "e") {
      interact();
      return;
    }
    if (k === "r") {
      if (read().arrival) change({ arrival: false });
      resetCamera();
    }
    if (["ArrowUp", "ArrowLeft", "ArrowRight", "ArrowDown"].includes(k)) e.preventDefault();
    // A press and release can both arrive between two rendered frames.
    if (read().ready) {
      input.keys.add(k);
      input.taps.add(k);
    }
  };
  const up = (e: KeyboardEvent) =>
    input.keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
  function rest() {
    vx = vz = cruise = actor.turn = actor.speed = 0;
  }
  const blur = () => {
    clearInput();
    rest();
  };
  window.addEventListener("keydown", down);
  window.addEventListener("keyup", up);
  window.addEventListener("blur", blur);
  document.addEventListener("visibilitychange", blur);
  let previous: Point = read().position;
  function tick(now: number) {
    frame = requestAnimationFrame(tick);
    const dt = Math.max(0, Math.min(0.08, (now - last) / 1000));
    last = now;
    if (input.reset !== reset) {
      reset = input.reset;
      actor.x = layout.spawn[0];
      actor.z = layout.spawn[1];
      actor.angle = 0;
      rest();
    }
    const g = read();
    const pad = gamepad();
    const action = !!pad?.buttons[0]?.pressed;
    const justPressed = action && !pressed;
    pressed = action;
    if (g.panel || document.hidden || !g.ready || (!g.flat && g.view !== "walk")) {
      rest();
      if (g.panel === "place" && isGuide(g.selected) && inRange(g.position, g.selected)) {
        const [x, z] = at(g.selected);
        actor.turn = shortest(Math.atan2(actor.x - x, actor.z - z) - actor.angle);
        actor.angle += actor.turn * blend(9, dt);
      }
      return;
    }
    if (justPressed && interact()) return;
    const [jX, jY] = stick(pad?.axes[0], pad?.axes[1]);
    const [pan, tilt] = stick(pad?.axes[2], pad?.axes[3]);
    const held = (k: string) => Number(input.keys.has(k) || input.taps.has(k));
    const look = pan + held("l") - held("j");
    if (!flat && (look || tilt)) {
      if (read().arrival) change({ arrival: false });
      input.yaw += look * dt * 2.4;
      input.pitch = Math.min(0.68, Math.max(-0.056, input.pitch + tilt * dt * 1.45));
    }
    const yaw = flat ? 0 : input.yaw;
    const strafe =
      held("d") - held("a") + held("ArrowRight") - held("ArrowLeft") + input.stick[0] + jX;
    const forward =
      held("w") - held("s") + held("ArrowUp") - held("ArrowDown") - input.stick[1] - jY;
    const magnitude = Math.hypot(strafe, forward);
    const run = input.run || held("Shift") || pad?.buttons[7]?.pressed;
    input.taps.clear();
    const p = [actor.x, actor.z];
    const auto = g.walking && magnitude < 0.04;
    if (g.walking && !auto) {
      if (g.destination) change({ walking: false });
      else stop();
    }
    let dx = 0,
      dz = 0;
    if (auto) {
      vx = vz = 0;
      let next = 1;
      while (next < g.path.length && distance(p, g.path[next]) < 0.012) next++;
      if (!g.path[next]) {
        stop();
        change({ position: p });
        rest();
        return;
      }
      if (next > 1) change({ path: [p, ...g.path.slice(next)] });
      const target = g.path[next],
        len = distance(p, target);
      const top = run ? 5.9 : g.destination ? 4.5 : 3.45;
      cruise += (top - cruise) * blend(10, dt);
      // Brake as we arrive. Follow each checked segment exactly through tight corners.
      const step = Math.min(
        len,
        cruise * dt,
        next === g.path.length - 1 ? Math.sqrt(22 * len) * dt : Infinity,
      );
      dx = ((target[0] - p[0]) * step) / len;
      dz = ((target[1] - p[1]) * step) / len;
      if (!flat && !look && !input.looking)
        input.yaw += shortest(Math.atan2(dx, -dz) - input.yaw) * blend(4, dt);
    } else {
      cruise = 0;
      const speed = magnitude < 0.04 ? 0 : (run ? 5.9 : 3.15) / Math.max(1, magnitude);
      const aimX = Math.cos(yaw) * strafe + Math.sin(yaw) * forward;
      const aimZ = Math.sin(yaw) * strafe - Math.cos(yaw) * forward;
      const reversing = vx * aimX + vz * aimZ < 0;
      const accel = blend(!speed || reversing ? 23 : 15, dt);
      vx += (aimX * speed - vx) * accel;
      vz += (aimZ * speed - vz) * accel;
      if (Math.hypot(vx, vz) < 0.021) vx = vz = 0;
      dx = vx * dt;
      dz = vz * dt;
    }
    let dest = p;
    if (dx || dz) {
      if (auto) dest = [p[0] + dx, p[1] + dz];
      else if (world) dest = world.move(p, dx, dz);
      else {
        dest = [...p];
        for (const i of [0, 1]) {
          const q = [...dest];
          q[i] += i ? dz : dx;
          if (clear(dest, q, obstacles, 0.29, true)) dest = q;
        }
      }
      if (!auto) dest = slidePastGuides(p, dest, layout.guides);
      const [left, top, right, bottom] = layout.bounds;
      const nextX = Math.max(left + 0.4, Math.min(right - 0.4, dest[0]));
      const nextZ = Math.max(top + 0.4, Math.min(bottom - 0.4, dest[1]));
      if (onSite(layout, [nextX, nextZ])) {
        actor.x = nextX;
        actor.z = nextZ;
      } else if (
        onSite(layout, [actor.x, nextZ]) &&
        !obstacles.some((b) => inside([actor.x, nextZ], b, 0.27))
      )
        actor.z = nextZ;
      else if (
        onSite(layout, [nextX, actor.z]) &&
        !obstacles.some((b) => inside([nextX, actor.z], b, 0.27))
      )
        actor.x = nextX;
    }
    const pos = [actor.x, actor.z];
    const moved = distance(pos, p);
    const speed = moved / Math.max(dt, 0.001);
    actor.travel += moved;
    actor.speed = speed < 0.01 ? 0 : speed;
    actor.turn =
      speed > 0.08 ? shortest(Math.atan2(p[0] - actor.x, p[1] - actor.z) - actor.angle) : 0;
    actor.angle += actor.turn * blend(16, dt);
    if (
      (now - published > 32 || !speed || g.arrival) &&
      (distance(g.position, pos) > 0.002 || g.yaw !== yaw)
    ) {
      published = now;
      change({ position: pos, yaw, arrival: false });
      if (
        g.destination &&
        inRange(pos, g.destination) &&
        distance(pos, at(g.destination)) < (isGuide(g.destination) ? 1.8 : 1.13)
      ) {
        stop();
        if (auto) details(g.destination);
      } else if (auto) change({ path: [pos, ...read().path.slice(1)] });
      else if (
        g.destination &&
        (distance(previous, pos) > 0.36 || !clear(pos, g.path[1] ?? pos, obstacles, 0.25))
      ) {
        previous = pos;
        change({ path: campusRoute(pos, g.destination) });
      }
    }
  }
  // The overview cameras render on demand. Keep their shortcuts active
  // without running a second animation loop to poll the movement controls.
  if (movingView) frame = requestAnimationFrame(tick);
  return () => {
    cancelled = true;
    world?.dispose();
    blur();
    cancelAnimationFrame(frame);
    window.removeEventListener("keydown", down);
    window.removeEventListener("keyup", up);
    window.removeEventListener("blur", blur);
    document.removeEventListener("visibilitychange", blur);
  };
}
