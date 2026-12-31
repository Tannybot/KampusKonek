"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Shadow } from "@react-three/drei/core/Shadow";
import { useRef, useEffect } from "react";
import * as T from "three";
import type { Character } from "@/lib/character";
import { useStudent } from "./student";
import { proportions } from "@/lib/character";

type PreviewProps = {
  character: Character;
  angle: number;
  speed: number;
  close: boolean;
  greet: boolean;
};
function Preview({ character, angle, speed, close, greet }: PreviewProps) {
  const model = useStudent(character);
  const turn = useRef(angle);
  const focus = useRef(0);
  const scale = proportions[character.build][1] * (character.student ? 0.965 : 1);
  const { camera, size } = useThree();
  useEffect(() => model.dispose, [model]);
  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.067);
    focus.current = T.MathUtils.damp(focus.current, close ? 1 : 0, 11, dt);
    const k = focus.current;
    const length = (4.02 - k * 2.22) * Math.max(1, ((0.58 + k * 0.23) * size.height) / size.width);
    camera.position.set(0, (1.28 + 0.245 * k) * scale, -length * scale);
    camera.lookAt(0, (0.826 + 0.521 * k) * scale, 0);
    model.animate(clock.elapsedTime, dt, speed, 0, greet && clock.elapsedTime % 2.4 < 1.9);
    turn.current = T.MathUtils.damp(turn.current, angle, 14, dt);
    model.rig.rotation.y = turn.current;
  });
  return (
    <>
      <hemisphereLight args={["#fffaff", "#f7e5ec", 1.84]} />
      <directionalLight position={[4, 6, -5]} intensity={1.84} color="#fff3df" />
      <directionalLight position={[-3, 3, 4]} intensity={2.1} color="#d4efff" />
      <primitive object={model.rig} dispose={null} />
      <Shadow position={[0, 0.008, 0]} scale={[0.91, 0.62, 1]} opacity={0.62} color="#173633" />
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
export default function FittingRoom(props: PreviewProps) {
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
