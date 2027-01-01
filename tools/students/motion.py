"""In-place clips share contact phases so walk and run can blend at any speed."""

from collections import defaultdict
from math import acos, atan2, cos, hypot, pi, sin

import numpy as np
from scipy.interpolate import CubicSpline

HIP, ANKLE = 0.906, 0.091
SIDES = [(-1, "R"), (1, "L")]


def skeleton(model):
    bone = model.bone
    bone("Hips", None, (0, HIP, 0))
    bone("Spine", "Hips", (0, 1.035, 0))
    bone("Chest", "Spine", (0, 1.22, 0))
    bone("Neck", "Chest", (0, 1.46, 0))
    bone("Head", "Neck", (0, 1.55, 0.006))
    bone("Eyes", "Head", (0, 1.612, 0.088))
    bone("Brows", "Head", (0, 1.644, 0.083))
    bone("Smile", "Head", (0, 1.542, 0.09))
    bone("Tail", "Head", (0, 1.589, -0.104))
    bone("Badge", "Chest", (0, 1.171, 0.15))
    for s, side in SIDES:
        bone("UpperArm" + side, "Chest", (s * 0.191, 1.399, 0))
        bone("Forearm" + side, "UpperArm" + side, (s * 0.222, 1.108, -0.005))
        bone("Hand" + side, "Forearm" + side, (s * 0.238, 0.854, 0.024))
        bone("Thigh" + side, "Hips", (s * 0.094, HIP, 0))
        bone("Shin" + side, "Thigh" + side, (s * 0.094, (HIP + ANKLE) / 2, 0))
        bone("Foot" + side, "Shin" + side, (s * 0.094, ANKLE, 0))


# One ankle cycle in hip space, with heel strike and toe-off on either side
# of the stance interval. Columns are time, reach, vertical lift and shoe pitch.
def cycle_curve(keys):
    t, *poses = np.asarray(keys).T
    return CubicSpline(t, np.asarray(poses).T, bc_type="periodic")


WALK = cycle_curve(
    [
        (0, 0, 0.108, 0.30),
        (0.125, 0.252, 0.047, 0.04),
        (0.21, 0.335, 0.024, -0.15),
        (0.26, 0.341, 0.012, -0.12),
        (0.31, 0.291, 0, 0),
        (0.5, 0, 0, 0),
        (0.69, -0.291, 0, 0),
        (0.76, -0.351, 0.033, 0.19),
        (0.845, -0.319, 0.104, 0.56),
        (1, 0, 0.108, 0.30),
    ]
)
RUN = cycle_curve(
    [
        (0, -0.063, 0.256, 0.61),
        (0.11, 0.272, 0.166, 0.13),
        (0.20, 0.413, 0.109, -0.05),
        (0.25, 0.44, 0.094, -0.15),
        (0.32, 0.397, 0.037, -0.12),
        (0.37, 0.345, 0.006, -0.018),
        (0.50, 0, 0, 0),
        (0.60, -0.28, 0.003, 0.03),
        (0.67, -0.426, 0.081, 0.42),
        (0.75, -0.50, 0.20, 0.78),
        (0.875, -0.394, 0.33, 0.93),
        (1, -0.063, 0.256, 0.61),
    ]
)


def clip(model, name, duration, steps, *, moving=False, run=False, turn=0, greet=False):
    tracks = defaultdict(list)
    for u in np.linspace(0, 1, steps + 1):
        a = 2 * pi * u
        cycle = sin(a) if moving else 0
        breath = sin(a) if not moving else 0
        shift = sin(a) * 0.009 if not moving else cos(a) * 0.016
        lean = turn * sin(pi * u) ** 2
        # Raise, hold through two wrist arcs and settle. Keep the greeting
        # readable even if the interaction ends before the clip does.
        wave = sin(pi * min(1, min(u, 1 - u) / 0.32) / 2) ** 2 if greet else 0
        if run:
            height = 0.804 + 0.065 * cycle**2
        elif moving:
            height = 0.875 - 0.041 * cycle**2
        else:
            height = HIP - 0.008 - 0.003 * cos(a)
        tracks["Hips", "translation"].append([shift, height, 0])

        def rotate(j, x=0, y=0, z=0):
            tracks[j, "rotation"].append([x, y, z])

        # Lift the eyebrows on recognition, then relax into a wider smile.
        # The corner weights keep the center of the lip on the face.
        for feature, delta in [
            ("Brows", 0.0013 * breath + wave * (0.004 + 0.002 * sin(a))),
            ("Smile", 0.0007 * breath + 0.0038 * wave),
        ]:
            offset = model.joints[feature][1] - model.joints["Head"][1]
            tracks[feature, "translation"].append(offset + [0, delta, 0])
        rotate("Hips", 0, -0.065 * cycle, -0.012 * cos(a) if moving else 0)
        rotate(
            "Spine",
            (0.155 if run else 0.059) if moving else 0.012 * breath,
            0.117 * cycle + 0.08 * lean,
            0.012 * breath - 0.02 * cycle - 0.07 * lean,
        )
        rotate(
            "Chest",
            -0.032 * breath,
            0.116 * cycle + 0.13 * lean + 0.075 * wave,
            -0.014 * breath - 0.02 * lean,
        )
        rotate("Neck", -0.032 * int(moving), -0.047 * cycle + 0.08 * lean)
        rotate(
            "Head",
            0.028 * breath - 0.085 * int(run) + wave * (0.046 + 0.046 * sin(2 * a)),
            -0.073 * cycle + 0.095 * breath + 0.19 * lean,
            0.025 * breath + 0.043 * wave + 0.041 * lean,
        )
        rotate(
            "Tail",
            0.031 * breath + (0.24 - 0.09 * sin(2 * a - 0.4) if moving else 0),
            0,
            0.09 * cycle - 0.04 * breath,
        )
        rotate(
            "Badge",
            -0.05 - 0.025 * breath - (0.13 + 0.09 * cos(2 * a) if moving else 0),
            0,
            0.1 * cycle + 0.025 * breath,
        )
        for s, side in SIDES:
            if moving:
                phase = (u + (0.5 if s < 0 else 0)) % 1
                forward, lift, pitch = (RUN if run else WALK)(phase)
                # Linear stance in world space, compensating the hip twist.
                # Ease back onto the spline during toe-off and heel strike.
                contact = 0.09 if run else 0.16
                k = np.clip((contact + 0.062 - abs(phase - 0.5)) / 0.062, 0, 1)
                planted = (0.5 - phase) * (2.88 if run else 1.6) - s * 0.0061 * cycle
                forward += (planted - forward) * k * k * (3 - 2 * k)
                pitch *= 1 - k
                lift *= 1 - k
            else:
                forward, lift, pitch = s * 0.05, 0, 0
            drop = height - ANKLE - max(0, lift)
            bend = acos(min(1, hypot(drop, forward) / (HIP - ANKLE)))
            thigh = -atan2(forward, drop) - bend
            rotate(
                "Thigh" + side, thigh, 0, (-shift / 0.82 + s * (0 if moving else 0.018))
            )
            rotate("Shin" + side, 2 * bend)
            rotate("Foot" + side, -2 * bend - thigh + pitch, s * 0.077)
            w = wave if side == "R" else 0
            rotate(
                "UpperArm" + side,
                0.118
                + sin(a - 0.12) * int(moving) * s * (0.69 if run else 0.45)
                + 0.021 * breath
                - 0.49 * w
                + 0.052 * s * int(not moving),
                w * 0.31,
                s * (0.035 + 0.015 * breath + 0.065 * int(run) + w * 1.16),
            )
            rotate(
                "Forearm" + side,
                -0.19
                - (0.88 if run else 0.22) * int(moving)
                - 0.063 * s * cycle
                - 0.25 * w,
                0,
                s * (w * (1.61 + 0.19 * sin(4 * a)) - 0.04),
            )
            rotate(
                "Hand" + side,
                0.075 * cos(a) * int(moving),
                -s * (0.14 + 1.34 * w),
                s * w * 0.28 * sin(4 * a - 0.65),
            )
    model.clips[name] = (np.linspace(0, duration, steps + 1), tracks)


def animations(model):
    clip(model, "Idle", 3.7, 24)
    clip(model, "Walk", 1, 32, moving=True)
    clip(model, "Run", 0.69, 32, moving=True, run=True)
    clip(model, "TurnLeft", 0.72, 12, turn=1)
    clip(model, "TurnRight", 0.72, 12, turn=-1)
    clip(model, "Interact", 1.84, 36, greet=True)
