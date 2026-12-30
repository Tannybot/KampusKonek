"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Shadow } from "@react-three/drei/core/Shadow";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as T from "three";
import {
  BookOpen,
  Stethoscope,
  Utensils,
  Monitor,
  DoorOpen,
  Car,
  MapPin,
  Building2,
  Wallet,
  GraduationCap,
  LifeBuoy,
  MessagesSquare,
  ClipboardList,
  Landmark,
  MessageCircleMore,
} from "lucide-react";
import layout from "@world/layout.json";
import { clear, distance } from "@world/navigation";
import { actor } from "@/lib/controller";
import { active, at, change, details, ids, input, isGuide, read, useGame } from "@/lib/game";
import { disposeTree, makeCampus } from "./scenery";
import { student } from "./student";

const blocks = layout.buildings.map((b) => b.rect);
const icons: Record<string, typeof BookOpen> = {
  "student-west": GraduationCap,
  "student-east": GraduationCap,
  library: BookOpen,
  clinic: Stethoscope,
  canteen: Utensils,
  registrar: ClipboardList,
  office: Landmark,
  entrance: DoorOpen,
  exit: DoorOpen,
  "lab-1": Monitor,
  "lab-2": Monitor,
  "lab-3": Monitor,
  garage: Car,
  auto: Car,
  guidance: LifeBuoy,
  cashier: Wallet,
  finance: Wallet,
  faculty: Building2,
  maya: MessageCircleMore,
  nico: MessagesSquare,
};
const point = new T.Vector3();
function Scene({ low, auto, adapt }: { low: boolean; auto: boolean; adapt: () => void }) {
  const { camera, gl, size } = useThree();
  const models = useMemo(() => [student(), ...layout.guides.map((g) => student(g.id))], []);
  const campus = useMemo(() => makeCampus(low), [low]);
  const trail = useRef<T.InstancedMesh>(null);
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
  useEffect(() => () => models.forEach((m) => disposeTree(m.rig)), [models]);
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
    models[0].rig.position.set(x, 0.038, z);
    models[0].rig.rotation.y = angle;
    models[0].animate(t, dt, speed);
    layout.guides.forEach(({ at: [gx, gz] }, i) => {
      const model = models[i + 1];
      model.rig.position.set(gx, 0.04, gz);
      model.rig.rotation.y = Math.atan2(gx - x, gz - z);
      model.animate(t + i * 1.32, dt, 0);
      model.rig.visible = Math.hypot(gx - x, gz - z) < (low ? 21 : 38);
    });
    const { yaw, pitch, zoom } = input;
    const length = zoom * (size.width / size.height < 0.85 ? 1.3 : 1);
    let arm = length;
    const dx = -Math.sin(yaw),
      dz = Math.cos(yaw);
    while (arm > 0.17 && !clear([x, z], [x + dx * arm, z + dz * arm], blocks, 0.24)) arm -= 0.16;
    const near = arm < 2.35;
    const h = 1.78 + arm * (0.013 + Math.sin(pitch));
    camera.position.set(x + dx * arm, h, z + dz * arm);
    camera.rotation.set(-pitch - (near ? 0.12 : 0), -yaw, 0, "YXZ");
    camera.updateMatrixWorld();
    models[0].rig.visible = !near;
    const target = g.destination || active(g).next?.id;
    const seen: number[][] = [];
    for (const id of target ? [target, ...ids.filter((k) => k !== target)] : ids) {
      const el = document.getElementById("mark-" + id);
      if (!el) continue;
      const pos = at(id),
        guide = isGuide(id),
        d = Math.hypot(x - pos[0], z - pos[1]);
      point.set(pos[0], guide ? 2.14 : 3.25, pos[1]).project(camera);
      const visible =
        point.z < 1 &&
        point.z > 0 &&
        Math.abs(point.x) < 0.95 &&
        Math.abs(point.y) < 0.78 &&
        (d < (guide ? 19 : 22) || id === target) &&
        d > (guide ? 1.2 : 3.1) &&
        clear([x, z], pos, blocks, 0.05);
      const px = (point.x * size.width) / 2,
        py = (point.y * size.height) / 2;
      if (visible && seen.some(([a, b]) => Math.abs(px - a) < 53 && Math.abs(py - b) < 64)) {
        el.style.visibility = "hidden";
        continue;
      }
      if (visible) seen.push([px, py]);
      el.style.visibility = visible ? "visible" : "hidden";
      if (visible)
        el.style.transform =
          "translate(-50%,-100%) translate(" +
          ((point.x + 1) * size.width) / 2 +
          "px," +
          ((1 - point.y) * size.height) / 2 +
          "px)";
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
      <fog attach="fog" args={["#caedff", 22, 85]} />
      <hemisphereLight args={["#fffaff", "#c3d5f5", 1.74]} />
      <directionalLight
        key={low ? "cached" : "live"}
        ref={sun}
        position={[-38, 115, 65]}
        intensity={2.18}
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
        <primitive object={rig} key={i}>
          <Shadow position={[0, 0.025, 0]} scale={[1.14, 0.76, 1]} opacity={0.61} color="#213536" />
        </primitive>
      ))}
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
  const drag = useRef<{ pointer: number; x: number; y: number } | null>(null);
  return (
    <div
      className="world"
      data-quality={low ? "low" : "high"}
      onPointerDown={(e) => {
        if (e.target instanceof HTMLButtonElement || drag.current !== null) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { pointer: e.pointerId, x: e.clientX, y: e.clientY };
      }}
      onPointerMove={(e) => {
        const anchor = drag.current;
        if (!anchor || anchor.pointer !== e.pointerId) return;
        input.yaw += (e.clientX - anchor.x) * 0.005;
        input.pitch = T.MathUtils.clamp(input.pitch + (e.clientY - anchor.y) * 0.003, -0.056, 0.68);
        anchor.x = e.clientX;
        anchor.y = e.clientY;
      }}
      onLostPointerCapture={() => (drag.current = null)}
      onWheel={(e) => {
        input.zoom = T.MathUtils.clamp(input.zoom + e.deltaY * 0.003, 3.1, 8.8);
      }}
    >
      <Canvas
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
          const Icon = icons[id] ?? MapPin,
            name = content.places.find((p) => p.id === id)?.name;
          return (
            <button
              key={id}
              id={"mark-" + id}
              className={
                "marker " + (target === id ? "target " : "") + (isGuide(id) ? "guide" : "")
              }
              onPointerDown={(e) => e.stopPropagation()}
              aria-label={"View " + name}
              onClick={() => details(id)}
            >
              <span>
                <Icon size={20} strokeWidth={2.35} />
              </span>
              {isGuide(id) && <strong>{name}</strong>}
            </button>
          );
        })}
    </div>
  );
}
