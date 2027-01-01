import * as T from "three";

const { clamp, damp, smoothstep } = T.MathUtils;

// A lean should never pull a planted foot back towards the idle pose.
const leans = new WeakMap<T.AnimationClip, T.AnimationClip>();
function upperBody(clip: T.AnimationClip) {
  let lean = leans.get(clip);
  if (!lean) {
    lean = clip.clone();
    lean.tracks = lean.tracks.filter((track) => /^(Spine|Chest|Neck|Head)\./.test(track.name));
    T.AnimationUtils.makeClipAdditive(lean);
    leans.set(clip, lean);
  }
  return lean;
}

export function studentMotion(
  body: T.Object3D,
  clips: T.AnimationClip[],
  height: number,
  personality: number,
) {
  const eyes = body.getObjectByName("Eyes")!;
  const mixer = new T.AnimationMixer(body);
  function sample(name: string, additive = false) {
    const clip = T.AnimationClip.findByName(clips, name);
    if (!clip) throw new Error("Missing student animation " + name);
    const action = mixer.clipAction(additive ? upperBody(clip) : clip).play();
    action.paused = true;
    return (progress: number, weight: number) => {
      action.time = progress * clip.duration;
      action.setEffectiveWeight(weight);
    };
  }
  const idle = sample("Idle"),
    walk = sample("Walk"),
    run = sample("Run"),
    left = sample("TurnLeft", true),
    right = sample("TurnRight", true),
    interact = sample("Interact");
  const energy = [1, 1.12, 1.04, 1.2, 0.87, 0.75][personality];
  let phase = 0,
    moving = 0,
    sprint = 0,
    lean = 0,
    elapsed = 2,
    greeting = false,
    gesture = 0;

  return function animate(
    t: number,
    dt: number,
    speed: number,
    turn = 0,
    greet = false,
    travel = speed * dt,
    preview = false,
  ) {
    // Blend the step length at low analog speeds as well as the cadence.
    // Travel is measured after collision resolution, independent of render FPS.
    const amplitude = Math.min(1, speed / 1.45);
    moving = damp(moving, amplitude, speed ? 23 : 16, dt);
    sprint = damp(sprint, smoothstep(speed, 2.55, 5.5), 14, dt);
    lean = damp(lean, clamp(turn, -1, 1), 12, dt);
    const stride = (1.6 + sprint * 1.28) * height * Math.max(0.12, moving);
    phase = (phase + clamp(travel / stride, 0, dt * 2.45)) % 1;
    const time = t * energy + personality * 0.67;
    const repeat = preview && greet && elapsed > 2.4;
    const spontaneous = !preview && personality === 1 && elapsed > 7 && moving < 0.05;
    if ((greet && !greeting) || repeat || spontaneous) elapsed = 0;
    greeting = greet;
    elapsed += dt;
    const progress = Math.min(1, elapsed / 1.84);
    gesture = damp(gesture, progress < 0.91 && (!preview || greet) ? 1 : 0, 19, dt);
    const wave = gesture * (1 - moving);
    idle((time / 3.7) % 1, 1 - moving - wave);
    walk(phase, moving * (1 - sprint));
    run(phase, moving * sprint);
    left(0.5, Math.max(0, lean));
    right(0.5, Math.max(0, -lean));
    interact(progress, wave);
    mixer.update(0);
    eyes.scale.y = 0.07 + 0.93 * smoothstep(Math.abs(Math.sin(time * 0.86 + 1)), 0.01, 0.078);
  };
}
