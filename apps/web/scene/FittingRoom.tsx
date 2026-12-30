"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Shadow } from "@react-three/drei/core/Shadow";
import { useMemo, useRef, useEffect } from "react";
import * as T from "three";
import type { Character } from "@/lib/character";
import { student } from "./student";
import { useSeal } from "./materials";
import { disposeTree } from "./scenery";

type PreviewProps = { character: Character; angle: number; speed: number };
function Preview({ character, angle, speed }: PreviewProps) {
  const seal = useSeal();
  const model = useMemo(() => student("player", seal, character), [character, seal]);
  const turn = useRef(angle);
  const { camera, size } = useThree();
  useEffect(() => () => disposeTree(model.rig), [model]);
  useEffect(() => {
    camera.position.set(0, 1.4, -5 * Math.max(1, (0.77 * size.height) / size.width));
    camera.lookAt(0, 0.985, 0);
  }, [camera, size]);
  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.067);
    model.animate(clock.elapsedTime, dt, speed);
    turn.current = T.MathUtils.damp(turn.current, angle, 14, dt);
    model.rig.rotation.y = turn.current;
  });
  return (
    <>
      <hemisphereLight args={["#fffaff", "#dfedd7", 1.58]} />
      <directionalLight position={[-3, 6, -5]} intensity={1.94} color="#fff4da" />
      <directionalLight position={[3, 3, 2]} intensity={2.55} color="#e5fffa" />
      <primitive object={model.rig} />
      <Shadow position={[0, 0.008, 0]} scale={[1.29, 0.78, 1]} opacity={0.62} color="#173633" />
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
        <mesh key={c} position={[0, y, 0]}>
          <cylinderGeometry args={[r, r, h, 80]} />
          <meshStandardMaterial color={c} />
        </mesh>
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]}>
        <ringGeometry args={[0.79, 0.799, 80]} />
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
