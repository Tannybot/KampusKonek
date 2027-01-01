"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Shadow, type ShadowType } from "@react-three/drei/core/Shadow";
import { memo, useRef, useEffect, useMemo, type RefObject } from "react";
import { useReducedMotion } from "motion/react";
import * as T from "three";
import type { Character } from "@/lib/character";
import { useStudent } from "./student";
import { proportions } from "@/lib/character";

type PreviewProps = {
  onReady: () => void;
  character: Character;
  angle: RefObject<number>;
  speed: number;
  close: boolean;
  greet: boolean;
};
function Preview({ character, angle, speed, close, greet, onReady }: PreviewProps) {
  const model = useStudent(character);
  const turn = useRef(angle.current);
  const reduced = useReducedMotion();
  const focus = useRef(0);
  const scale = proportions[character.build][1] * (character.student ? 0.965 : 1);
  const feet = useMemo(
    () =>
      ["FootL", "FootR"].map((name) => ({
        bone: model.rig.getObjectByName(name)!,
        shadow: null as ShadowType | null,
      })),
    [model],
  );
  const { camera, size } = useThree();
  // The canvas exists before useStudent finishes loading the rig and textures.
  useEffect(() => {
    const frame = requestAnimationFrame(onReady);
    return () => cancelAnimationFrame(frame);
  }, [onReady]);
  useEffect(() => model.dispose, [model]);
  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.067);
    const target = close ? 1 : 0;
    focus.current = reduced ? target : T.MathUtils.damp(focus.current, target, 11, dt);
    const k = focus.current;
    const length = (4.13 - k * 2.2) * Math.max(1, ((0.58 + k * 0.23) * size.height) / size.width);
    camera.position.set(0, (1.28 + 0.245 * k) * scale, -length * scale);
    camera.lookAt(0, (0.865 + 0.525 * k) * scale, 0);
    model.animate(clock.elapsedTime, dt, speed, 0, greet, speed * dt, true);
    turn.current = reduced ? angle.current : T.MathUtils.damp(turn.current, angle.current, 14, dt);
    model.rig.rotation.y = turn.current;
    for (const { bone, shadow } of feet) {
      if (!shadow) continue;
      bone.localToWorld(shadow.position.set(0, -0.084, 0.059));
      const lift = Math.max(0, shadow.position.y / scale - 0.007);
      shadow.material.opacity = 0.72 * Math.exp(-lift * 19);
      shadow.position.y = 0.01;
      shadow.rotation.z = turn.current;
    }
  });
  return (
    <>
      <hemisphereLight args={["#fffaff", "#ffe1d6", 1.58]} />
      <directionalLight position={[-4, 6, -5]} intensity={2.15} color="#fff3df" />
      <directionalLight position={[3, 3, 4]} intensity={2.48} color="#d4efff" />
      <primitive object={model.rig} dispose={null} />
      {feet.map((foot) => (
        <Shadow
          key={foot.bone.name}
          ref={(mesh) => {
            foot.shadow = mesh;
          }}
          scale={[0.24, 0.43, 1]}
          color="#172d29"
        />
      ))}
      <Shadow position={[0, 0.008, 0]} scale={[0.91, 0.62, 1]} opacity={0.44} color="#173633" />
      <Shadow
        position={[0.17, 0.007, 0.05]}
        scale={[1.83, 0.95, 1]}
        opacity={0.25}
        color="#103a31"
      />
      {(
        [
          [-0.075, 0.97, 0.064, "#135245"],
          [-0.056, 0.976, 0.026, "#ffcb54"],
          [-0.03, 0.966, 0.036, "#348469"],
          [-0.013, 0.948, 0.022, "#ffefb6"],
          [-0.005, 0.92, 0.01, "#fff8dc"],
        ] as const
      ).map(([y, r, h, c]) => (
        <mesh key={c} position={[0, y, 0]} scale={[0.77, 1, 0.77]}>
          <cylinderGeometry args={[r, r, h, 80]} />
          <meshStandardMaterial color={c} />
        </mesh>
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]}>
        <ringGeometry args={[0.65, 0.657, 80]} />
        <meshBasicMaterial color="#e3c785" />
      </mesh>
    </>
  );
}
function FittingRoom(props: PreviewProps) {
  return (
    <Canvas
      flat
      camera={{ fov: 32, near: 0.1, far: 20 }}
      dpr={[1, 1.8]}
      gl={{ alpha: true, antialias: true }}
    >
      <Preview {...props} />
    </Canvas>
  );
}

export default memo(FittingRoom);
