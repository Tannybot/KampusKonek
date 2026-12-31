"use client";
import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as T from "three";
import layout from "@world/layout.json";
import { PlaceIcon } from "@/components/Icons";
import seed from "@world/content.json";
const originalNames = new Map(seed.places.map((p) => [p.id, p.name]));
import { at, change, details, isGuide, read, switchView, useGame, targets } from "@/lib/game";
import { miniature, roofHeight } from "./miniature";
import { useSeal } from "./materials";
import { gatewayAnchor, streetZ, portalX } from "./entrance";
import { site, frontHeight, wingEave, wingRise } from "./site";
import { disposeTree } from "./scenery";
import { Portrait } from "@/components/Portrait";

const aliases: Record<string, string> = {
  "student-west": "Student Center",
  "student-east": "Student Center",
  office: "President Office",
  "lab-1": "Computer Lab 1",
  auto: "Automotive Lab",
  electrical: "Electrical Lab",
  cot21: "COT-21",
  cot22: "COT-22",
  entrance: "Main entrance",
  "dd-tech": "DD Tech.",
};
const priorities = [
  "library",
  "registrar",
  "clinic",
  "student-west",
  "auto",
  "exit",
  "electrical",
  "canteen",
  "garage",
  "office",
  "sac",
  "lab-1",
  "cashier",
  "conference",
  "entrance",
  "dd-tech",
  "hot",
  "faculty",
  "hrd",
  "lab-3",
  "student-east",
  "cot21",
  "cot03",
  "guidance",
  "stock",
  "hm",
  "housekeeping",
  "finance",
  "kitchen",
  "lab-2",
  "cot22",
  "supply",
  "bsc",
];
const anchors = new Map(layout.buildings.map((b) => [b.id, [b.rect[0], roofHeight(b), b.rect[1]]]));
anchors.set("entrance", gatewayAnchor);
anchors.set("exit", [site.exit.x, 4.8, site.exit.z]);
const reach = (id: string) =>
  anchors.get(id === "cot03" ? "drawing-4" : id) ?? [at(id)[0], 1.8, at(id)[1]];
type Pose = { x: number; z: number; tilt: number; yaw: number; zoom: number; fov: number };
const clamp = T.MathUtils.clamp;
function preset(aerial: boolean, portrait: boolean): Pose {
  return aerial
    ? { x: -2, z: 0, tilt: 0.58, yaw: -0.59, zoom: 1.02, fov: 39 }
    : { x: -1, z: 0, tilt: portrait ? 1.07 : 0.905, yaw: portrait ? 0.34 : 0.82, zoom: 1, fov: 10 };
}
function openingPose(aerial: boolean, aspect: number): Pose {
  const start = preset(aerial, aspect < 0.88);
  if (!aerial || new URLSearchParams(location.search).get("focus") !== "right-side") return start;
  // Optional aerial bookmark. Fit and normal mode changes still show the whole site.
  return {
    ...start,
    x: site.front.end - 4,
    z: site.east.south - 7,
    yaw: -1.03,
    tilt: 0.64,
    zoom: Math.min(2.6, (heightFor(true, aspect) * aspect) / 60),
  };
}
function heightFor(aerial: boolean, aspect: number) {
  return aerial
    ? Math.max(114, 138 / aspect)
    : aspect < 0.88
      ? Math.max(171, 127 / aspect)
      : Math.max(162, 181 / aspect);
}
// The taller right wing can hide guides and destinations across the lane.
// Use a handful of bounds instead of raycasting all the façade instances.
const occluders = [
  new T.Box3(
    new T.Vector3(site.east.west, 0, site.east.north),
    new T.Vector3(site.streetX(site.east.north) - 1, wingEave, site.east.south),
  ),
  new T.Box3(
    new T.Vector3(site.east.west, wingEave, site.east.north + 5),
    new T.Vector3(site.streetX(site.east.north) - 3, wingEave + wingRise, site.east.south - 5),
  ),
  new T.Box3(
    new T.Vector3(site.front.right, 0, site.front.z - site.front.depth),
    new T.Vector3(site.front.end, frontHeight, site.front.z),
  ),
];
const sight = new T.Ray(),
  hit = new T.Vector3();
function hiddenByWing(camera: T.Camera, point: T.Vector3) {
  sight.origin.copy(camera.position);
  sight.direction.subVectors(point, camera.position).normalize();
  const distance = camera.position.distanceToSquared(point);
  return occluders.some(
    (box) => sight.intersectBox(box, hit) && camera.position.distanceToSquared(hit) < distance,
  );
}
// Ground-plane bounds also provide a cheap touch target when a label is hidden.
const footprints = layout.buildings.flatMap((b) => {
  const id = b.id === "drawing-4" ? "cot03" : b.id;
  if (!Object.hasOwn(targets, id)) return [];
  const [x, z, w, d] = b.rect;
  return [
    {
      id,
      box: new T.Box3(
        new T.Vector3(x - w / 2, 0, z - d / 2),
        new T.Vector3(x + w / 2, roofHeight(b), z + d / 2),
      ),
    },
  ];
});
footprints.push({
  id: "entrance",
  box: new T.Box3(
    new T.Vector3(portalX - 9.3, 0, streetZ - 2.5),
    new T.Vector3(portalX + 9.3, gatewayAnchor[1], streetZ + 2.5),
  ),
});
type Rig = {
  goal: Pose;
  invalidate: () => void;
  pick?: (x: number, y: number) => void;
  aspect: number;
  moving: boolean;
};
const pos = new T.Vector3();
function Scene({ rig, low }: { rig: Rig; low: boolean }) {
  const view = useGame((g) => g.view),
    labels = useGame((g) => g.labels),
    request = useGame((g) => g.cameraRequest);
  const aerial = view === "aerial";
  const { camera, gl, size, invalidate } = useThree();
  const seal = useSeal();
  const world = useMemo(() => miniature(low, seal), [low, seal]);
  const sun = useRef<T.DirectionalLight>(null);
  const pose = useRef({ ...rig.goal });
  const path = useGame((s) => s.path),
    destination = useGame((s) => s.destination);
  const trail = useMemo(() => {
    if (path.length < 2) return null;
    const curve = new T.CurvePath<T.Vector3>();
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        b = path[i];
      curve.add(new T.LineCurve3(new T.Vector3(a[0], 0.48, a[1]), new T.Vector3(b[0], 0.48, b[1])));
    }
    const line = new T.Mesh(
      new T.TubeGeometry(curve, Math.max(40, Math.ceil(curve.getLength() / 0.38)), 0.54, 6, false),
      new T.MeshBasicMaterial({ color: "#ffd432", depthTest: false, transparent: true }),
    );
    line.renderOrder = 8;
    return line;
  }, [path]);
  useEffect(
    () => () => {
      if (trail) disposeTree(trail);
    },
    [trail],
  );
  useEffect(() => () => disposeTree(world), [world]);
  useEffect(() => {
    const onLost = (e: Event) => {
      e.preventDefault();
      change({ flat: true, unavailable: true });
    };
    gl.domElement.addEventListener("webglcontextlost", onLost);
    return () => gl.domElement.removeEventListener("webglcontextlost", onLost);
  }, [gl]);
  useEffect(() => {
    rig.invalidate = invalidate;
    rig.pick = (x, y) => {
      const ray = new T.Raycaster();
      ray.setFromCamera(new T.Vector2((2 * x) / size.width - 1, 1 - (2 * y) / size.height), camera);
      const point = new T.Vector3();
      let nearest = Infinity,
        selected = "";
      for (const { id, box } of footprints) {
        if (ray.ray.intersectBox(box, point)) {
          const dist = point.distanceTo(ray.ray.origin);
          if (dist < nearest && !hiddenByWing(camera, point)) {
            nearest = dist;
            selected = id;
          }
        }
      }
      if (selected) details(selected);
    };
    rig.aspect = size.width / size.height;
    if (sun.current) {
      sun.current.shadow.autoUpdate = false;
      sun.current.shadow.needsUpdate = true;
    }
    invalidate();
  }, [camera, world, invalidate, rig, size]);
  const portrait = size.width / size.height < 0.88;
  useEffect(() => {
    rig.goal = openingPose(aerial, rig.aspect);
    invalidate();
  }, [aerial, portrait, rig, invalidate]);
  useEffect(() => {
    if (!request) return;
    const p = rig.goal;
    switch (request.command) {
      case "align":
        p.yaw = Math.round(p.yaw / (2 * Math.PI)) * 2 * Math.PI;
        break;
      case "fit":
        rig.goal = { ...preset(aerial, portrait), zoom: aerial ? 0.72 : portrait ? 0.84 : 0.93 };
        break;
      case "in":
        p.zoom = clamp(p.zoom * 1.38, 0.66, 6);
        break;
      case "out":
        p.zoom = clamp(p.zoom / 1.38, 0.66, 6);
        break;
      case "rotate":
        p.yaw += Math.PI / 4;
        break;
      case "tilt":
        p.tilt = p.tilt > 1.24 ? 0.54 : Math.min(1.53, p.tilt + 0.32);
        break;
      case "focus":
        if (request.target) {
          const [x, , z] = reach(request.target);
          p.x = x;
          p.z = z;
          p.zoom = portrait ? 3.9 : 2.6;
        }
    }
    invalidate();
  }, [request, rig, aerial, portrait, invalidate]);
  useEffect(() => {
    invalidate();
  }, [labels, path, destination, invalidate]);
  const measure = useRef(new Map<string, number>());
  const controls = useRef<DOMRect[]>([]);
  const names = useGame((s) => s.content.places);
  const ready = useGame((s) => s.ready);
  useEffect(() => {
    if (!ready) return;
    // Measure the HUD after it mounts and whenever its responsive layout changes.
    // Keep layout reads out of the pan and zoom loop.
    controls.current = Array.from(document.querySelectorAll(".atlas-ui > :not(.toast)"))
      .map((el) => el.getBoundingClientRect())
      .filter((rect) => rect.width > 0);
    measure.current.clear();
    invalidate();
  }, [ready, names, size, aerial, destination, invalidate]);
  useFrame((_, dt) => {
    if (!read().ready) change({ ready: true });
    const p = pose.current,
      goal = rig.goal;
    let again = false;
    for (const k of Object.keys(p) as (keyof Pose)[]) {
      if (Math.abs(p[k] - goal[k]) < 0.0003) p[k] = goal[k];
      else {
        p[k] = T.MathUtils.damp(p[k], goal[k], rig.moving ? 33 : 12, clamp(dt, 0.012, 0.08));
        again = true;
      }
    }
    const cam = camera as T.PerspectiveCamera;
    cam.fov = p.fov;
    const height = heightFor(aerial, rig.aspect) / p.zoom;
    const radius = height / (2 * Math.tan((p.fov * Math.PI) / 360));
    // A portrait map can put the camera thousands of units from the paths.
    // Preserve depth precision between the paving and its background at fit zoom.
    cam.near = Math.max(1, radius * 0.04);
    cam.far = Math.max(2600, radius + 450);
    cam.updateProjectionMatrix();
    const depth = Math.cos(p.tilt) * radius;
    cam.position.set(
      p.x - Math.sin(p.yaw) * depth,
      Math.sin(p.tilt) * radius + 2,
      p.z + Math.cos(p.yaw) * depth,
    );
    cam.rotation.set(-p.tilt, -p.yaw, 0, "YXZ");
    cam.updateMatrixWorld();
    const bearing = document.getElementById("bearing");
    if (bearing) {
      bearing.style.transform = "rotate(" + -p.yaw + "rad)";
      const label = bearing.nextElementSibling;
      const degrees = Math.round(T.MathUtils.radToDeg(p.yaw));
      const heading = T.MathUtils.euclideanModulo(degrees, 360) + "°";
      if (label && label.textContent !== heading) label.textContent = heading;
    }
    const root = gl.domElement.closest(".atlas");
    if (root) {
      root.setAttribute("data-zoom", p.zoom.toFixed(2));
      root.setAttribute("data-yaw", p.yaw.toFixed(2));
      root.setAttribute("data-tilt", p.tilt.toFixed(2));
    }
    const width = size.width,
      h = size.height;
    const taken: number[][] = [];
    const focus = request?.command === "focus" ? request.target : undefined;
    const order = [
      ...new Set([
        focus,
        destination,
        "entrance",
        "you",
        ...(p.zoom > 1.42 ? layout.guides.map((a) => a.id) : []),
        ...priorities,
        ...layout.guides.map((a) => a.id),
      ]),
    ];
    for (const id of order) {
      if (!id) continue;
      const element = document.getElementById("pin-" + id);
      if (!element) continue;
      const self = id === "you",
        guide = isGuide(id),
        priority = id === focus || id === destination;
      const [x, y, z] = self ? [read().position[0], 1.6, read().position[1]] : reach(id);
      pos.set(x, y, z);
      if (!priority && !self && id !== "entrance" && hiddenByWing(cam, pos)) {
        element.style.visibility = "hidden";
        continue;
      }
      pos.project(cam);
      const px = Math.round((1 + pos.x) * width * 0.5),
        py = Math.round((1 - pos.y) * h * 0.5);
      let w = measure.current.get(id);
      if (!w) {
        w = element.offsetWidth;
        measure.current.set(id, w);
      }
      const left = px - w / 2,
        right = px + w / 2,
        space = 8;
      const allowed =
        self ||
        priority ||
        (labels &&
          (!guide || p.zoom > 1.42) &&
          (id !== "student-east" || p.zoom > 1.22) &&
          (!aerial || p.zoom > 1.23 || priorities.indexOf(id) < 10));
      const offset = 16;
      const yPin =
        allowed &&
        pos.z < 1 &&
        pos.z > -1 &&
        left > 4 &&
        right < width - 4 &&
        py > 18 &&
        py < h - 20
          ? (self || guide ? [py] : [py, py + offset, py - offset]).find(
              (yValue) =>
                !controls.current.some(
                  (box) =>
                    left < box.right + space &&
                    right > box.left - space &&
                    yValue > box.top - 24 &&
                    yValue < box.bottom + 24,
                ) &&
                !taken.some(
                  ([l, r, j]) => left < r + space && right > l - space && Math.abs(j - yValue) < 48,
                ),
            )
          : undefined;
      const show = yPin !== undefined;
      element.style.visibility = show ? "visible" : "hidden";
      if (show) {
        taken.push([left, right, yPin]);
        element.style.transform = "translate3d(" + px + "px," + yPin + "px,0) translate(-50%,-50%)";
      }
    }
    if (again) invalidate();
  });
  return (
    <>
      <hemisphereLight args={["#fffbee", "#c7d4db", 1.87]} />
      <directionalLight
        ref={sun}
        castShadow
        position={[-77, 128, 76]}
        intensity={1.98}
        color="#fff2db"
        shadow-camera-left={-118}
        shadow-camera-right={118}
        shadow-camera-top={128}
        shadow-camera-bottom={-128}
        shadow-camera-near={0.1}
        shadow-camera-far={360}
        shadow-mapSize-width={low ? 1024 : 2048}
        shadow-mapSize-height={low ? 1024 : 2048}
        shadow-normalBias={0.085}
        shadow-bias={-0.00026}
      />
      <primitive object={world} />
      {trail && <primitive object={trail} />}
    </>
  );
}

export default function Overview() {
  const { view, content, quality, cameraRequest, destination } = useGame();
  const aerial = view === "aerial";
  const low =
    quality === "Low" ||
    (quality === "Auto" && (innerWidth < 740 || navigator.hardwareConcurrency <= 4));
  const rig = useMemo<Rig>(
    () => ({
      goal: openingPose(read().view === "aerial", innerWidth / innerHeight),
      aspect: innerWidth / innerHeight,
      invalidate: () => {},
      moving: false,
    }),
    [],
  );
  const tap = useRef<number[] | null>(null);
  const ignoreClick = useRef(false);
  const fingers = useRef(new Map<number, [number, number]>());
  function pan(dx: number, dy: number) {
    const p = rig.goal,
      u = heightFor(aerial, rig.aspect) / p.zoom / window.innerHeight;
    const x = -dx * u,
      z = (-dy * u) / Math.sin(p.tilt);
    p.x = clamp(p.x + Math.cos(p.yaw) * x - Math.sin(p.yaw) * z, -53, 53);
    p.z = clamp(p.z + Math.sin(p.yaw) * x + Math.cos(p.yaw) * z, -78, 78);
  }
  function zoom(ratio: number, x: number, y: number) {
    const p = rig.goal;
    const k = clamp(p.zoom * ratio, 0.66, 6);
    pan((innerWidth / 2 - x) * (1 - p.zoom / k), (innerHeight / 2 - y) * (1 - p.zoom / k));
    p.zoom = k;
  }
  function end(e: React.PointerEvent) {
    fingers.current.delete(e.pointerId);
    rig.moving = fingers.current.size > 0;
  }
  return (
    <div
      className={"atlas " + view}
      aria-label={aerial ? "Campus aerial view" : "Interactive campus map"}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        const pin = (e.target as Element).closest("button");
        ignoreClick.current = fingers.current.size > 0;
        tap.current = fingers.current.size === 0 && e.button === 0 ? [e.clientX, e.clientY] : null;
        (pin ?? e.currentTarget).setPointerCapture(e.pointerId);
        fingers.current.set(e.pointerId, [e.clientX, e.clientY]);
        rig.moving = true;
      }}
      onClickCapture={(e) => {
        if (e.detail && ignoreClick.current) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
      onPointerUp={(e) => {
        if (
          !(e.target as Element).closest("button") &&
          tap.current &&
          fingers.current.has(e.pointerId) &&
          Math.hypot(e.clientX - tap.current[0], e.clientY - tap.current[1]) < 5
        )
          rig.pick?.(e.clientX, e.clientY);
        tap.current = null;
        end(e);
      }}
      onLostPointerCapture={end}
      onPointerCancel={end}
      onPointerMove={(e) => {
        const old = fingers.current.get(e.pointerId);
        if (!old) return;
        if (
          tap.current &&
          Math.hypot(e.clientX - tap.current[0], e.clientY - tap.current[1]) >= 5
        ) {
          tap.current = null;
          ignoreClick.current = true;
        }
        const [x, y] = [e.clientX, e.clientY],
          dx = x - old[0],
          dy = y - old[1],
          p = rig.goal;
        fingers.current.set(e.pointerId, [x, y]);
        const other = Array.from(fingers.current.entries()).find(([id]) => id !== e.pointerId)?.[1];
        if (other) {
          const prev = Math.hypot(old[0] - other[0], old[1] - other[1]);
          if (prev > 10)
            zoom(
              Math.hypot(x - other[0], y - other[1]) / prev,
              (x + other[0]) / 2,
              (y + other[1]) / 2,
            );
          pan(dx / 2, dy / 2);
        } else if (aerial !== Boolean(e.shiftKey || e.buttons === 2)) {
          p.yaw += dx * 0.007;
          p.tilt = clamp(p.tilt + dy * 0.005, 0.43, 1.53);
        } else pan(dx, dy);
        rig.invalidate();
      }}
      onWheel={(e) => {
        zoom(Math.exp(clamp(-e.deltaY * 0.0015, -0.5, 0.5)), e.clientX, e.clientY);
        rig.invalidate();
      }}
      onDoubleClick={(e) => {
        if (!(e.target as Element).closest("button")) {
          zoom(1.6, e.clientX, e.clientY);
          rig.invalidate();
        }
      }}
    >
      <Canvas
        frameloop="demand"
        dpr={low ? [1, 1.28] : [1, 2]}
        camera={{ near: 1, far: 2600 }}
        shadows={{ type: T.PCFSoftShadowMap }}
        flat
        gl={{ antialias: true, toneMapping: T.NoToneMapping }}
      >
        <Scene rig={rig} low={low} />
      </Canvas>

      {content.places.map(({ id, name, category }) => (
        <button
          key={id}
          id={"pin-" + id}
          data-category={category}
          className={
            "atlas-pin" + (id === destination || id === cameraRequest?.target ? " emphasized" : "")
          }
          onClick={() => details(id)}
          aria-label={name}
        >
          <span className="pin-content">
            {isGuide(id) ? <Portrait id={id} /> : <PlaceIcon id={id} size={16} />}
            {originalNames.get(id) === name ? (aliases[id] ?? name) : name}
          </span>
        </button>
      ))}
      <button
        id="pin-you"
        className="atlas-location"
        aria-label="Walk from my position"
        title="Walk from my position"
        onClick={() => switchView("walk")}
      >
        <span />
      </button>
    </div>
  );
}
