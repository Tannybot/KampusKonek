"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Shadow } from "@react-three/drei/core/Shadow";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as T from "three";
import { MapPin, PlaceIcon } from "@/components/Icons";
import layout from "@world/layout.json";
import { clear, distance } from "@world/navigation";
import { wallClearance } from "@world/site";
import { site } from "./site";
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
  walkTo,
} from "@/lib/game";
import { disposeTree, makeCampus } from "./scenery";
import { useStudent, useGuides } from "./student";
import { useSeal } from "./materials";
import { Portrait } from "@/components/Portrait";
import { portalX, streetZ } from "./entrance";
import { useHudLayout } from "./useHudLayout";

const guideIds = layout.guides.map((g) => g.id);
const blocks = layout.buildings.map((b) => b.rect);
const point = new T.Vector3();
function Scene({ low, auto, adapt }: { low: boolean; auto: boolean; adapt: () => void }) {
  const { camera, gl, size } = useThree();
  const hud = useHudLayout();
  const seal = useSeal();
  const character = useGame((g) => g.character)!;
  const player = useStudent(character);
  const guides = useGuides(guideIds);
  const models = useMemo(() => [player, ...guides], [player, guides]);
  const campus = useMemo(() => makeCampus(low, seal), [low, seal]);
  const approach = useRef(read().arrival ? 1 : 0);
  const lastReset = useRef(input.reset);
  const exterior = useMemo(() => new T.Vector3(), []);
  const trail = useRef<T.InstancedMesh>(null);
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
  useEffect(() => () => models.forEach((m) => m.dispose()), [models]);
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
    }
    approach.current = T.MathUtils.damp(approach.current, g.arrival ? 1 : 0, 5.5, dt);
    const intro = approach.current;
    models[0].rig.position.set(x, 0.038, z);
    models[0].rig.rotation.y = angle;
    models[0].animate(
      t,
      dt,
      speed,
      actor.turn,
      g.panel === "place" && inRange(g.position, g.selected),
    );
    layout.guides.forEach(({ at: [gx, gz] }, i) => {
      const model = models[i + 1];
      model.rig.position.set(gx, 0.04, gz);
      const range = Math.hypot(gx - x, gz - z);
      const facing = Math.atan2(gx - x, gz - z);
      const turn = facing - model.rig.rotation.y;
      model.rig.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-6 * dt));
      model.rig.visible = range < (low ? 21 : 38);
      if (model.rig.visible) model.animate(t + i * 1.32, dt, 0, 0, range < 7);
    });
    const { yaw, pitch, zoom } = input;
    const aspect = size.width / size.height;
    const length = zoom * (1.3 - 0.3 * T.MathUtils.smoothstep(aspect, 0.6, 1));
    const dx = -Math.sin(yaw),
      dz = Math.cos(yaw);
    let arm = wallClearance(site.walls, x, z, dx, dz, length);
    while (arm > 0.17 && !clear([x, z], [x + dx * arm, z + dz * arm], blocks, 0.24)) arm -= 0.16;
    const near = arm < 2.35;
    const h = Math.min(z > 65 ? 3.22 : Infinity, 1.78 + arm * (0.013 + Math.sin(pitch)));
    camera.position.set(x + dx * arm, h, z + dz * arm);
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
      T.MathUtils.lerp(-pitch - (near ? 0.12 : 0), elevation, intro),
      -T.MathUtils.lerp(yaw, bearing, intro),
      0,
      "YXZ",
    );
    camera.updateMatrixWorld();
    models[0].rig.visible = !near;
    const target = g.destination || active(g).next?.id;
    const { controls, markers, viewport } = hud.current;
    const seen: DOMRect[] = [];
    for (const id of target ? [target, ...ids.filter((k) => k !== target)] : ids) {
      const el = document.getElementById("mark-" + id);
      if (!el) continue;
      const pos = at(id),
        guide = isGuide(id),
        d = Math.hypot(x - pos[0], z - pos[1]);
      const gate = id === "entrance" && intro > 0.55;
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
        (d < (guide ? 19 : 22) || id === target) &&
        (gate || d > (guide ? 1.2 : 3.1)) &&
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
      if (end) {
        endpoint.current.position.set(end[0], 0.086, end[1]);
        endpoint.current.scale.setScalar(0.94 + 0.11 * Math.sin(5 * t));
      }
    }
    const mesh = trail.current;
    if (mesh) {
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
  const game = useGame(),
    { quality, content, showMarkers, destination } = game;
  const [adaptive, setAdaptive] = useState(
    () => window.innerWidth < 760 || navigator.hardwareConcurrency <= 4,
  );
  const low = quality === "Low" || (quality === "Auto" && adaptive);
  const target = destination || active(game).next?.id;
  const camera = useRef<T.Camera | null>(null);
  const drag = useRef<{ pointer: number; x: number; y: number; moved: boolean } | null>(null);
  function release() {
    drag.current = null;
    input.looking = false;
  }
  return (
    <div
      className="world"
      data-quality={low ? "low" : "high"}
      onPointerDown={(e) => {
        if (e.button !== 0 || e.target instanceof HTMLButtonElement || drag.current !== null)
          return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { pointer: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
      }}
      onPointerMove={(e) => {
        const anchor = drag.current;
        if (!anchor || anchor.pointer !== e.pointerId) return;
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
        if (anchor.moved || !camera.current) return;
        // The opening shot is outside the boundary, so enter along the gate path first.
        if (read().arrival) return enterGate();
        const b = e.currentTarget.getBoundingClientRect();
        const ray = new T.Raycaster();
        ray.setFromCamera(
          new T.Vector2(
            (2 * (e.clientX - b.left)) / b.width - 1,
            1 - (2 * (e.clientY - b.top)) / b.height,
          ),
          camera.current,
        );
        const hit = ray.ray.intersectPlane(
          new T.Plane(new T.Vector3(0, 1, 0), -0.04),
          new T.Vector3(),
        );
        if (hit) walkTo([hit.x, hit.z]);
      }}
      onLostPointerCapture={release}
      onPointerCancel={release}
      onWheel={(e) => {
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
        <Scene low={low} auto={quality === "Auto"} adapt={() => setAdaptive(true)} />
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
                {guide ? <Portrait id={id} /> : id === "entrance" ? <MapPin /> : <PlaceIcon id={id} />}
              </span>
              {(guide || id === "entrance") && <strong>{name}</strong>}
            </button>
          );
        })}
    </div>
  );
}
