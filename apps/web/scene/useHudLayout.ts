import { useEffect, useRef } from "react";
import { useThree } from "@react-three/fiber";
import { change, useGame } from "@/lib/game";

const controlSelector =
  ":scope > :not(.stick-zone, .camera-tools), .joystick, .camera-tools > div";

// Markers move every frame. Only measure their footprints and the controls
// when the layout changes, including when a route or interaction appears.
export function useHudLayout() {
  const ready = useGame((s) => s.ready);
  const { gl, size, invalidate } = useThree();
  useEffect(() => {
    const canvas = gl.domElement;
    const onLost = (event: Event) => {
      event.preventDefault();
      change({ flat: true, unavailable: true });
    };
    canvas.addEventListener("webglcontextlost", onLost);
    return () => canvas.removeEventListener("webglcontextlost", onLost);
  }, [gl]);
  const layout = useRef({
    controls: [] as DOMRect[],
    markers: new Map<Element, DOMRect>(),
    viewport: null as DOMRect | null,
  });
  useEffect(() => {
    const scene = gl.domElement.closest(".world, .atlas");
    const hud = document.querySelector(".hud");
    if (!scene || !hud || !ready) return;

    const resize = new ResizeObserver(() => {
      layout.current.viewport = hud.getBoundingClientRect();
      layout.current.controls = Array.from(hud.querySelectorAll(controlSelector))
        .map((el) => el.getBoundingClientRect())
        .filter((r) => r.width > 0);
      layout.current.markers = new Map(
        Array.from(scene.querySelectorAll(":scope > button"), (el) => [
          el,
          el.getBoundingClientRect(),
        ]),
      );
      invalidate();
    });
    const observe = () => {
      resize.disconnect();
      resize.observe(hud);
      hud.querySelectorAll(controlSelector).forEach((el) => resize.observe(el));
      scene.querySelectorAll(":scope > button").forEach((el) => resize.observe(el));
    };
    const changes = new MutationObserver(observe);
    changes.observe(hud, { childList: true });
    changes.observe(scene, { childList: true });
    // A floating stick changes position without resizing. Ignore its moving thumb.
    const joystick = hud.querySelector(".joystick");
    if (joystick) changes.observe(joystick, { attributeFilter: ["style"] });
    observe();
    return () => {
      changes.disconnect();
      resize.disconnect();
    };
  }, [ready, gl, size, invalidate]);
  return layout;
}
