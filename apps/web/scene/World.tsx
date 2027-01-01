"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Shadow } from "@react-three/drei/core/Shadow";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { useShallow } from "zustand/react/shallow";
import * as T from "three";
import { MapPin, PlaceIcon } from "@/components/Icons";
import layout from "@world/layout.json";
import { clear, distance } from "@world/navigation";
import { cameraClearance, pickWalkTarget } from "./walkCamera";
import { actor } from "@/lib/controller";
import {
  active,
  at,
  change,
  details,
  enterGate,
  ids,
  input,
  isGuide,
  inRange,
  read,
  useGame,
} from "@/lib/game";
import { disposeTree, makeCampus } from "./scenery";
import { useStudent, useGuides, preloadGuides } from "./student";
import { useSeal } from "./materials";
import { Portrait } from "@/components/Portrait";
import { portalX, streetZ } from "./entrance";
import { useHudLayout } from "./useHudLayout";

const guideIds = layout.guides.map((g) => g.id);
// Walk is dynamically imported. Fetch both guide resources while the player
// and campus textures load, using the same R3F cache as the creator.
preloadGuides();
const blocks = layout.buildings.map((b) => b.rect);
const point = new T.Vector3();
const shortest = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
function Scene({
  low,
  auto,
  adapt,
  target,
}: {
  low: boolean;
  auto: boolean;
  adapt: () => void;
  target?: string;
}) {
  const { camera, gl, size } = useThree();
  const reduced = useReducedMotion();
  const order = useMemo(
    () => (target ? [target, ...ids.filter((id) => id !== target)] : ids),
    [target],
  );
  const hud = useHudLayout();
  const seal = useSeal();
  const character = useGame((g) => g.character)!;
  const player = useStudent(character);
  const guides = useGuides(guideIds);
  const models = useMemo(() => [player, ...guides], [player, guides]);
  const campus = useMemo(() => makeCampus(low, seal), [low, seal]);
  const approach = useRef(read().arrival ? 1 : 0);
  const travel = useRef(actor.travel);
  const follow = useRef({ yaw: input.yaw, pitch: input.pitch, arm: Infinity, near: false });
  const framing = useRef({ pan: 0, manual: false, lastYaw: input.yaw });
  const guideTimes = useMemo(() => guides.map(() => ({ wait: 0, waving: false })), [guides]);
  const projection = useMemo(() => new T.Matrix4(), []);
  const lastMarkers = useRef<Map<Element, DOMRect> | null>(null);
  const lastReset = useRef(input.reset);
  const exterior = useMemo(() => new T.Vector3(), []);
  const trail = useRef<T.InstancedMesh>(null);
  const drawnPath = useRef<ReturnType<typeof read>["path"] | null>(null);
  const endpoint = useRef<T.Mesh>(null);
  const sun = useRef<T.DirectionalLight>(null);
  // Cache the static campus shadow on constrained devices. Moving characters
  // keep their contact shadows without being baked into the ground.
  useLayoutEffect(() => {
    for (const { rig } of models)
      rig.traverse((o) => {
        if (o instanceof T.Mesh && o.material instanceof T.MeshStandardMaterial)
          o.castShadow = !low;
      });
    if (sun.current) {
      sun.current.shadow.autoUpdate = !low;
      sun.current.shadow.needsUpdate = true;
    }
  }, [low, models, campus]);
  const performance = useRef({ frames: 0, elapsed: 0 });
  const dummy = useMemo(() => new T.Object3D(), []);
  useEffect(() => {
    const canvas = gl.domElement;
    const lost = (e: Event) => {
      e.preventDefault();
      change({ flat: true, unavailable: true });
    };
    // A camera swipe is consumed by the world. Keep the browser from treating
    // it as a fling and using the next HUD tap to stop inertial scrolling.
    const swipe = (e: TouchEvent) => {
      if (e.cancelable) e.preventDefault();
    };
    canvas.addEventListener("touchmove", swipe, { passive: false });
    canvas.addEventListener("webglcontextlost", lost);
    return () => {
      canvas.removeEventListener("touchmove", swipe);
      canvas.removeEventListener("webglcontextlost", lost);
    };
  }, [gl]);
  useEffect(() => () => disposeTree(campus), [campus]);
  useEffect(() => player.dispose, [player]);
  useEffect(() => () => guides.forEach((m) => m.dispose()), [guides]);
  useFrame(({ clock }, delta) => {
    const g = read(),
      dt = Math.min(delta, 0.08),
      t = clock.elapsedTime;
    if (!g.ready) change({ ready: true });
    if (t > 2 && !low && auto && performance.current.frames < 120) {
      const p = performance.current;
      p.frames++;
      p.elapsed += delta;
      if (p.frames >= 60 && p.frames / p.elapsed < 24) adapt();
    }
    const { x, z, angle, speed } = actor;
    if (lastReset.current !== input.reset) {
      lastReset.current = input.reset;
      approach.current = 1;
      follow.current = { yaw: 0, pitch: input.pitch, arm: Infinity, near: false };
      framing.current = { pan: 0, manual: false, lastYaw: input.yaw };
      travel.current = actor.travel;
    }
    const goal = g.arrival ? 1 : 0;
    approach.current =
      reduced || Math.abs(approach.current - goal) < 0.0001
        ? goal
        : T.MathUtils.damp(approach.current, goal, 5.5, dt);
    const intro = approach.current;
    const engaging = g.panel === "place" && inRange(g.position, g.selected);
    player.rig.position.set(x, 0.044, z);
    player.rig.rotation.y = angle;
    let glance = 0;
    let companion: number[] | undefined;
    layout.guides.forEach(({ id, at: [gx, gz] }, i) => {
      const model = guides[i];
      const state = guideTimes[i];
      const range = Math.hypot(gx - x, gz - z);
      model.rig.visible = range < (low ? 21 : 38);
      if (!model.rig.visible) {
        state.waving = false;
        return;
      }
      model.rig.position.set(gx, 0.044, gz);
      state.wait += dt;
      if (range > 10 && state.wait < (low ? 1 / 12 : 1 / 24)) return;
      const step = state.wait;
      state.wait = 0;
      const facing = Math.atan2(gx - x, gz - z);
      const turn = shortest(facing - model.rig.rotation.y);
      model.rig.rotation.y += turn * (1 - Math.exp(-7 * step));
      state.waving = range < (state.waving ? 7.8 : 7) && clear([x, z], at(id), blocks, 0.05);
      if (range < 3.6 && state.waving) {
        const offset = shortest(facing + Math.PI - angle);
        companion = at(id);
        if (!engaging && Math.abs(offset) < 1.65)
          glance = offset * (1 - T.MathUtils.smoothstep(range, 1.8, 3.6)) * 0.65;
      }
      model.animate(t + i * 1.32, step, 0, turn, state.waving);
    });
    player.animate(t, dt, speed, actor.turn + glance, engaging, actor.travel - travel.current);
    travel.current = actor.travel;
    const view = follow.current;
    const rate = reduced ? 1 : 1 - Math.exp(-(input.looking ? 40 : 19) * dt);
    view.yaw += shortest(input.yaw - view.yaw) * rate;
    view.pitch += (input.pitch - view.pitch) * rate;
    if (Math.abs(shortest(input.yaw - view.yaw)) < 0.00001) view.yaw = input.yaw;
    if (Math.abs(input.pitch - view.pitch) < 0.00001) view.pitch = input.pitch;
    const { yaw, pitch } = view;
    const aspect = size.width / size.height;
    const length = input.zoom * (1.3 - 0.3 * T.MathUtils.smoothstep(aspect, 0.6, 1));
    const dx = -Math.sin(yaw),
      dz = Math.cos(yaw);
    const limit = cameraClearance(x, z, dx, dz, Math.max(12, length));
    // Retract immediately at solid walls, then ease back to the zoom setting.
    const desired = Math.min(limit, length);
    view.arm =
      reduced || !Number.isFinite(view.arm)
        ? desired
        : Math.min(limit, T.MathUtils.damp(view.arm, desired, 12, dt));
    if (Math.abs(view.arm - desired) < 0.0001) view.arm = desired;
    const arm = view.arm;
    const near = arm < (view.near ? 1.4 : 1.15);
    view.near = near;
    const h = Math.min(z > 65 ? 3.22 : Infinity, 1.78 + arm * (0.013 + Math.sin(pitch)));
    camera.position.set(x + dx * arm, h, z + dz * arm);
    // A guide alongside the player can fall outside a narrow vertical screen.
    // Pan the lens towards the pair at rest. A manual look takes priority
    // until the player leaves the conversation area.
    const focus = framing.current;
    if (!companion) focus.manual = false;
    else if (input.looking || (!g.walking && focus.lastYaw !== input.yaw)) focus.manual = true;
    focus.lastYaw = input.yaw;
    let pan = 0;
    if (companion && !focus.manual && speed < 0.12 && aspect < 0.85 && !near && !reduced) {
      const ox = companion[0] - x,
        oz = companion[1] - z;
      const depth = arm - ox * dx - oz * dz;
      const offset = Math.atan2(ox * dz - oz * dx, depth);
      const blend = 1 - T.MathUtils.smoothstep(aspect, 0.56, 0.85);
      pan = T.MathUtils.clamp(offset * 0.5, -0.16, 0.16) * blend;
    }
    focus.pan =
      reduced || Math.abs(pan - focus.pan) < 0.00001
        ? pan
        : T.MathUtils.damp(focus.pan, pan, input.looking ? 28 : 8, dt);
    // Start outside the gate. Movement or camera input eases into the
    // familiar follow camera while the player's real position stays on the plan.
    const setback = Math.max(17.4, 16.7 / aspect);
    const bearing = T.MathUtils.lerp(0.115, 0.292, T.MathUtils.smoothstep(aspect, 0.72, 1.04));
    exterior.set(
      portalX - Math.tan(bearing) * setback - T.MathUtils.smoothstep(aspect, 1.04, 1.48) * 2.66,
      1.82,
      streetZ + setback,
    );
    camera.position.lerp(exterior, intro);
    const elevation = Math.atan2(5.15, setback / Math.cos(bearing));
    camera.rotation.set(
      T.MathUtils.lerp(-pitch - 0.12 * (1 - T.MathUtils.smoothstep(arm, 1, 2.5)), elevation, intro),
      -(yaw + shortest(bearing - yaw) * intro + focus.pan * (1 - intro)),
      0,
      "YXZ",
    );
    camera.updateMatrixWorld();
    player.rig.visible = !near;
    const { controls, markers, viewport } = hud.current;
    // The actors keep breathing while stationary. Marker positions only
    // depend on the camera and measured HUD, so skip redundant DOM writes.
    const moved = !projection.equals(camera.matrixWorld) || lastMarkers.current !== markers;
    projection.copy(camera.matrixWorld);
    lastMarkers.current = markers;
    const seen: DOMRect[] = [];
    for (const id of moved ? order : []) {
      const el = document.getElementById("mark-" + id);
      if (!el) continue;
      const pos = at(id),
        guide = isGuide(id),
        d = Math.hypot(x - pos[0], z - pos[1]);
      const gate = id === "entrance" && intro > 0.55;
      if (!gate && id !== target && d >= (guide ? 19 : 22)) {
        if (el.style.visibility === "visible") el.style.visibility = "hidden";
        continue;
      }
      if (gate) point.set(portalX, 9.26, streetZ + 0.8);
      else point.set(pos[0], guide ? 2.37 : 3.25, pos[1]);
      point.project(camera);
      if (id === "entrance") el.classList.toggle("portal-tag", gate);
      if (id === "ronie") el.classList.toggle("street-guide", intro > 0.48);
      const box = markers.get(el);
      const visible =
        box &&
        viewport &&
        point.z < 1 &&
        point.z > 0 &&
        Math.abs(point.x) < 0.95 &&
        Math.abs(point.y) < 0.78 &&
        (gate || d > (guide ? 1.2 : 1.8)) &&
        clear([x, z], pos, blocks, 0.05);
      if (!visible) {
        el.style.visibility = "hidden";
        continue;
      }
      const px = ((point.x + 1) * size.width) / 2;
      const py = ((1 - point.y) * size.height) / 2;
      const width = Math.max(44, box.width);
      const left = px - width / 2;
      // The entrance label can sit below the minimap. Keep other labels
      // above their anchors so they never cover the characters' faces.
      const candidates = gate ? [py, py + 24, py + 48] : [py, py - 24, py - 48];
      const y = candidates.find((bottom) => {
        const overlaps = (r: DOMRect) =>
          left < r.right + 5 &&
          left + width > r.left - 5 &&
          bottom > r.top - 5 &&
          bottom - box.height < r.bottom + 5;
        return (
          left > viewport.left &&
          left + width < viewport.right &&
          bottom >= box.height &&
          !controls.some(overlaps) &&
          !seen.some(overlaps)
        );
      });
      el.style.visibility = y === undefined ? "hidden" : "visible";
      if (y !== undefined) {
        seen.push(new DOMRect(left, y - box.height, width, box.height));
        el.style.transform = `translate(-50%,-100%) translate(${px}px,${y}px)`;
      }
    }
    if (endpoint.current) {
      const end = g.path.at(-1);
      endpoint.current.visible = !!end && g.walking && !g.destination;
      if (end && endpoint.current.visible) {
        endpoint.current.position.set(end[0], 0.086, end[1]);
        endpoint.current.scale.setScalar(reduced ? 1 : 0.94 + 0.11 * Math.sin(5 * t));
      }
    }
    const mesh = trail.current;
    if (mesh && drawnPath.current !== g.path) {
      drawnPath.current = g.path;
      let count = 0,
        remainder = 0.55;
      for (let i = 1; i < g.path.length; i++) {
        const a = g.path[i - 1],
          b = g.path[i],
          len = distance(a, b);
        while (remainder < len && count < 420) {
          const u = remainder / len;
          dummy.position.set(a[0] + u * (b[0] - a[0]), 0.083, a[1] + u * (b[1] - a[1]));
          dummy.scale.set(0.105, 0.029, 0.105);
          dummy.updateMatrix();
          mesh.setMatrixAt(count++, dummy.matrix);
          remainder += 0.69;
        }
        remainder -= len;
      }
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
    }
  });
  return (
    <>
      <fog attach="fog" args={["#d1edf3", 20, 88]} />
      <hemisphereLight args={["#fffaff", "#d2dfec", 1.89]} />
      <directionalLight
        key={low ? "cached" : "live"}
        ref={sun}
        position={[-38, 115, 65]}
        intensity={2.01}
        color="#fff1d6"
        castShadow
        shadow-mapSize-width={low ? 1024 : 2048}
        shadow-mapSize-height={low ? 1024 : 2048}
        shadow-camera-left={-88}
        shadow-camera-right={88}
        shadow-camera-bottom={-92}
        shadow-camera-top={92}
        shadow-camera-near={0.1}
        shadow-camera-far={260}
        shadow-normalBias={0.027}
        shadow-bias={-0.00016}
        shadow-radius={3}
      />
      <primitive object={campus} />
      {models.map(({ rig }, i) => (
        <primitive object={rig} key={i} dispose={null}>
          <Shadow position={[0, 0.025, 0]} scale={[1.05, 0.68, 1]} opacity={0.68} color="#1e3531" />
        </primitive>
      ))}
      <mesh ref={endpoint} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[0.28, 0.4, 32]} />
        <meshBasicMaterial color="#ffb607" />
      </mesh>
      <instancedMesh args={[undefined, undefined, 420]} ref={trail} frustumCulled={false}>
        <sphereGeometry args={[1, 8, 6]} />
        <meshBasicMaterial color="#ffbf17" />
      </instancedMesh>
    </>
  );
}
export default function World() {
  const game = useGame(
    useShallow((g) => ({
      quality: g.quality,
      content: g.content,
      showMarkers: g.showMarkers,
      destination: g.destination,
      mission: g.mission,
      visited: g.visited,
    })),
  );
  const { quality, content, showMarkers, destination } = game;
  const [adaptive, setAdaptive] = useState(
    () => window.innerWidth < 760 || navigator.hardwareConcurrency <= 4,
  );
  const low = quality === "Low" || (quality === "Auto" && adaptive);
  const target = destination || active(game).next?.id;
  const camera = useRef<T.Camera | null>(null);
  const panel = useGame((g) => g.panel);
  const drag = useRef<{ pointer: number; x: number; y: number; moved: boolean } | null>(null);
  function release(e?: React.PointerEvent) {
    if (e && drag.current?.pointer !== e.pointerId) return;
    drag.current = null;
    input.looking = false;
  }
  useEffect(() => {
    if (panel) release();
    const reset = () => release();
    window.addEventListener("blur", reset);
    document.addEventListener("visibilitychange", reset);
    return () => {
      reset();
      window.removeEventListener("blur", reset);
      document.removeEventListener("visibilitychange", reset);
    };
  }, [panel]);
  return (
    <div
      className="world"
      data-quality={low ? "low" : "high"}
      onPointerDown={(e) => {
        if (
          e.button !== 0 ||
          !(e.target instanceof HTMLCanvasElement) ||
          drag.current ||
          read().panel
        )
          return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { pointer: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
      }}
      onPointerMove={(e) => {
        const anchor = drag.current;
        if (!anchor || anchor.pointer !== e.pointerId || read().panel) return;
        if (!anchor.moved && Math.hypot(e.clientX - anchor.x, e.clientY - anchor.y) < 5) return;
        anchor.moved = input.looking = true;
        if (read().arrival) change({ arrival: false });
        input.yaw += (e.clientX - anchor.x) * 0.005;
        input.pitch = T.MathUtils.clamp(input.pitch + (e.clientY - anchor.y) * 0.003, -0.056, 0.68);
        anchor.x = e.clientX;
        anchor.y = e.clientY;
      }}
      onPointerUp={(e) => {
        const anchor = drag.current;
        if (!anchor || anchor.pointer !== e.pointerId) return;
        release();
        if (
          anchor.moved ||
          !camera.current ||
          read().panel ||
          !read().ready ||
          Math.hypot(e.clientX - anchor.x, e.clientY - anchor.y) >= 5
        )
          return;
        // The opening shot is outside the boundary, so enter along the gate path first.
        if (read().arrival) return enterGate();
        const b = e.currentTarget.getBoundingClientRect();
        pickWalkTarget(
          camera.current,
          new T.Vector2(
            (2 * (e.clientX - b.left)) / b.width - 1,
            1 - (2 * (e.clientY - b.top)) / b.height,
          ),
        );
      }}
      onLostPointerCapture={release}
      onPointerCancel={release}
      onWheel={(e) => {
        if (read().panel || !(e.target instanceof HTMLCanvasElement)) return;
        if (read().arrival) change({ arrival: false });
        input.zoom = T.MathUtils.clamp(input.zoom + e.deltaY * 0.003, 3.1, 8.8);
      }}
    >
      <Canvas
        onCreated={(state) => {
          camera.current = state.camera;
        }}
        camera={{ fov: 60, near: 0.06, far: 390 }}
        shadows={{ type: T.PCFSoftShadowMap }}
        gl={{ antialias: true, powerPreference: "high-performance", toneMapping: T.NoToneMapping }}
        flat
        dpr={low ? [0.8, 1] : [1, 1.65]}
      >
        <Scene
          low={low}
          auto={quality === "Auto"}
          target={target}
          adapt={() => setAdaptive(true)}
        />
      </Canvas>
      {ids
        .filter((id) => showMarkers || target === id)
        .map((id) => {
          const guide = isGuide(id),
            name = content.places.find((p) => p.id === id)?.name;
          return (
            <button
              key={id}
              id={"mark-" + id}
              className={"marker " + (target === id ? "target " : "") + (guide ? "guide" : "")}
              onPointerDown={(e) => e.stopPropagation()}
              aria-label={"View " + name}
              onClick={() => details(id)}
            >
              <span>
                {guide ? (
                  <Portrait id={id} />
                ) : id === "entrance" ? (
                  <MapPin />
                ) : (
                  <PlaceIcon id={id} />
                )}
              </span>
              {(guide || id === "entrance") && <strong>{name}</strong>}
            </button>
          );
        })}
    </div>
  );
}
