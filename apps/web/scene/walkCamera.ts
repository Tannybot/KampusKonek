import * as T from "three";
import layout from "@world/layout.json";
import { isFront, wallClearance } from "@world/site";
import { site } from "./site";
import { at, details, notify, walkTo } from "@/lib/game";
import { looks } from "@/lib/guides";
import { proportions } from "@/lib/character";

const buildings = layout.buildings.map(({ id, rect: [x, z, w, d], floors }) => {
  const h = isFront(id) ? 14 : floors * 3.26;
  const bounds = new T.Box3().setFromCenterAndSize(
    new T.Vector3(x, h / 2, z),
    new T.Vector3(w, h, d),
  );
  return { id, bounds, camera: bounds.clone().expandByScalar(0.24) };
});
const guides = layout.guides.map(({ id, at: [x, z] }) => {
  const [width, height] = proportions[looks[id].character.build];
  return {
    id,
    start: new T.Vector3(x, 0.29, z),
    end: new T.Vector3(x, 1.62 * height, z),
    radius: width * 0.32,
  };
});
const ground = new T.Plane(new T.Vector3(0, 1, 0), -0.04);
const ray = new T.Ray();
const contact = new T.Vector3();

// One analytic ray per frame replaces repeated scans in fixed-length steps.
export function cameraClearance(x: number, z: number, dx: number, dz: number, length: number) {
  let limit = wallClearance(site.walls, x, z, dx, dz, length);
  ray.origin.set(x, 1, z);
  ray.direction.set(dx, 0, dz);
  for (const { camera } of buildings) {
    if (camera.containsPoint(ray.origin)) return 0;
    if (ray.intersectBox(camera, contact)) limit = Math.min(limit, ray.origin.distanceTo(contact));
  }
  return limit;
}

export function pickWalkTarget(camera: T.Camera, ndc: T.Vector2) {
  const cast = new T.Raycaster();
  cast.setFromCamera(ndc, camera);
  const { ray } = cast;
  const hit = ray.intersectPlane(ground, new T.Vector3());
  let nearest = hit ? ray.origin.distanceTo(hit) : Infinity;
  let selected = "";
  for (const { id, bounds } of buildings) {
    if (!ray.intersectBox(bounds, contact)) continue;
    const distance = ray.origin.distanceTo(contact);
    if (distance < nearest) {
      nearest = distance;
      selected = id;
    }
  }
  for (const { id, start, end, radius } of guides) {
    const gap = ray.distanceSqToSegment(start, end, contact);
    if (gap > radius * radius) continue;
    const distance = ray.origin.distanceTo(contact);
    if (distance < nearest && distance < 19) {
      nearest = distance;
      selected = id;
    }
  }
  if (selected && at(selected)) return details(selected);
  if (hit && !selected) return walkTo([hit.x, hit.z]);
  notify("Choose open ground inside campus.", "warning");
}
