"""Facial planes, inset eyes and swept hair locks, in the head's rest space."""

from math import cos, pi, sin

import numpy as np
from anatomy import skull
from mesh import blend, smooth
from motion import SIDES


def face(m, female):
    def front(x, y):
        def bump(cx, cy, wx, wy):
            return np.exp(-(((abs(x) - cx) / wx) ** 2) - ((y - cy) / wy) ** 2)

        # Rounded cheek planes, a short bridge with a lifted tip and a soft chin.
        taper = 1 - (0.17 if female else 0.1) * smooth(y, 1.59, 1.51)
        radius = (x / (0.082 * taper)) ** 2 + ((y - 1.616) / 0.115) ** 2
        return (
            0.045
            + 0.056 * np.maximum(0, 1 - 0.92 * radius) ** 0.76
            + 0.009 * bump(0, 1.582, 0.013, 0.033)
            + 0.012 * bump(0, 1.568, 0.011, 0.009)
            + 0.005 * bump(0.012, 1.565, 0.007, 0.006)
            + 0.007 * bump(0.045, 1.583, 0.027, 0.021)
            - 0.004 * bump(0.038, 1.613, 0.025, 0.017)
            + 0.009 * bump(0, 1.542, 0.03, 0.017)
            + 0.012 * bump(0, 1.515, 0.034, 0.019)
        )

    def skin(xyz):
        x, y, z = xyz.T
        cheek = np.exp(-(((abs(x) - 0.052) / 0.024) ** 2) - ((y - 1.582) / 0.017) ** 2)
        socket = np.exp(-(((abs(x) - 0.038) / 0.028) ** 2) - ((y - 1.624) / 0.018) ** 2)
        warmth = (cheek + socket * 0.62) * smooth(z, 0.04, 0.065)
        shade = (
            1
            - 0.16 * smooth(y, 1.64, 1.69)
            - 0.2 * np.exp(-(((y - 1.494) / 0.026) ** 2))
        )
        return ([255, 255, 255] - warmth[:, None] * [0, 39, 27]) * shade[:, None]

    skull(m, female, front, skin)
    for s, _ in SIDES:
        # Eyelid art follows the curved socket. Both eyes share a blink joint.
        u, v = np.meshgrid(np.linspace(0, 1, 17), np.linspace(0, 1, 11))
        x = s * (0.009 + u * 0.059)
        y = 1.612 + (v - 0.5) * (0.046 if female else 0.042) - 0.002 * (u - 0.5)
        z = front(x, y) + 0.002 + 0.0032 * np.sin(u * pi) * np.sin(v * pi)
        m.print_patch(
            np.stack((x, y, z), -1), "Eyes", (320 * (s > 0), 0, 320, 185), flip=s < 0
        )
        pts = [
            (s * x, y, front(x, y) + 0.0018)
            for x, y in [(0.014, 1.641), (0.031, 1.648), (0.05, 1.648), (0.066, 1.639)]
        ]
        m.sweep(
            "Features",
            pts,
            [0.0017, 0.0034 if female else 0.005, 0.0033, 0.00025],
            "Brows",
            "362329",
            depth=0.52,
            n=7,
            steps=13,
        )
        m.sweep(
            "Features",
            [
                (s * x, y, front(x, y) + 0.00065)
                for x, y in [(0.005, 1.561), (0.009, 1.562), (0.012, 1.562)]
            ],
            [0.0002, 0.00095, 0.00015],
            "Head",
            "9c5c50",
            n=5,
        )
    u, v = np.meshgrid(np.linspace(-1, 1, 17), np.linspace(0, 1, 6))
    x, y = u * 0.029, 1.532 + v * 0.02
    m.print_patch(
        np.stack((x, y, front(x, y) + 0.0016), -1),
        lambda x, y, z: blend("Head", "Smile", smooth(abs(x), 0.006, 0.028)),
        (0, 193, 240, 80),
    )


def hair(m, cut):
    part = "Hair_" + str(cut)
    tied = cut in (3, 5)
    short = cut == 7
    # Cap flows from the temple line down to the nape.
    a, v = np.meshgrid(np.linspace(-pi, pi, 49), np.linspace(0, 1, 17))
    edge = (
        (1.22 if tied else 1.17)
        + 0.84 * (1 - np.cos(a))
        - 0.18 * np.exp(-(((abs(a) - 1.6) / 0.25) ** 2))
    )
    p = edge * (1 - v) + 0.009 * v
    x = (0.098 if short else 0.104) * np.sin(p) * np.sin(a)
    y = 1.634 + (0.123 if short else 0.133) * np.cos(p)
    z = -0.004 + (0.109 if short else 0.118) * np.sin(p) * np.cos(a)
    scalp = np.stack((x, y, z), -1)
    inset = scalp[0] * [0.85, 1, 0.85]
    m.surface(part, np.concatenate((inset[None], scalp)), "Head", "e1d8d7", wrap=True)

    def lock(points, r, axis=(0, 0, 1), weights="Head", shade="ffffff", depth=0.48):
        m.sweep(part, points, r, weights, shade, depth=depth, axis=axis, n=8, steps=14)

    if cut in (0, 3):
        # Asymmetric crest curling away from the forehead. Follow each broad
        # ribbon with a finer curl to break up the silhouette at the tips.
        for i in range(6):
            f = i / 5
            lift = (0.011 if cut == 0 else 0.004) * sin(4 * i)
            start = -0.061 + f * 0.032
            sweep = [
                (start, 1.696 + 0.039 * f, 0.055 - 0.034 * f),
                (start + 0.01, 1.716 + 0.028 * f + lift, 0.095 - 0.037 * f),
                (0.004, 1.703 + 0.055 * f + lift, 0.109 - 0.07 * f),
                (0.054, 1.675 + 0.06 * f, 0.101 - 0.053 * f),
                (0.096, 1.644 + 0.051 * f, 0.051 - 0.052 * f),
                (0.096 + 0.006 * f, 1.591 + 0.073 * f, 0.028 - 0.054 * f),
            ]
            if cut == 0:
                sweep[3] = (0.045, 1.673 + 0.056 * f + lift, 0.118 - 0.057 * f)
                sweep[4] = (0.078 + 0.019 * f, 1.67 + 0.048 * f, 0.09 - 0.052 * f)
                sweep[-1] = (
                    0.071 + 0.042 * f,
                    1.636 + 0.079 * f + lift,
                    0.077 - 0.042 * f,
                )
            lock(
                sweep,
                [0.003, 0.021, 0.024, 0.021, 0.013, 0.0005],
                (0.3, 0.38, 1),
                shade=["f8f0eb", "d7c8c5", "fffaf6"][i % 3],
                depth=0.56,
            )
        for i in range(4):
            f = i / 3
            lock(
                [
                    (-0.034, 1.718 + 0.028 * f, 0.07 - 0.032 * f),
                    (-0.069, 1.707 + 0.035 * f, 0.087 - 0.053 * f),
                    (-0.095, 1.658 + 0.053 * f, 0.05 - 0.054 * f),
                    (-0.089 - 0.014 * f, 1.607 + 0.063 * f, 0.027 - 0.05 * f),
                ],
                [0.014, 0.021, 0.017, 0.001],
                (-0.65, 0.5, 0.7),
                depth=0.62,
            )
    for s, _ in SIDES:
        # Thin face-framing locks leave the ear partially visible.
        lock(
            [
                (s * 0.076, 1.698, 0.053),
                (s * 0.088, 1.66, 0.044),
                (s * 0.091, 1.613, 0.032),
                (s * (0.089 if tied else 0.084), 1.556 if tied else 1.595, 0.042),
            ],
            [0.012, 0.014, 0.006, 0.00045],
            axis=(s, 0, 0.4),
        )
        for i in range(7):
            # Curve the crown into the nape before it gathers at the tie.
            angle = 0.91 + i * 0.30
            dx, dz = s * sin(angle), cos(angle)
            end = 1.61 - 0.058 * i / 6 + 0.011 * sin(i * 7)
            if tied:
                end = 1.61 - 0.017 * i / 6
            if cut == 6:
                end = 1.439 + 0.021 * cos(i * 4)
            pts = [
                (s * 0.012, 1.748, 0.001),
                (0.07 * dx, 1.737, 0.081 * dz),
                (0.093 * dx, 1.697, 0.105 * dz),
                (0.102 * dx, 1.639, 0.113 * dz),
                ((0.086 if cut != 6 else 0.114) * dx, end, 0.101 * dz - 0.018),
            ]
            if tied:
                pts[-2] = (0.104 * dx, 1.634, 0.116 * dz - 0.006)
                pts[-1] = (dx * 0.042, 1.593, -0.109)
            lock(
                pts,
                [0.017, 0.026, 0.025, 0.016, 0.001],
                (dx, 0, dz),
                shade=["ddced0", "f1e9eb", "e6dada"][i % 3],
                depth=0.32,
            )
        if cut == 3:
            lock(
                [
                    (s * 0.082, 1.674, 0.054),
                    (s * 0.092, 1.623, 0.051),
                    (s * 0.086, 1.563, 0.057),
                    (s * 0.101, 1.516, 0.041),
                    (s * 0.094, 1.474, 0.023),
                ],
                [0.008, 0.012, 0.009, 0.005, 0.0002],
                (s, 0, 0.6),
                depth=0.67,
            )
        if short or cut in (0, 3):
            continue
        # Lay a continuous curved fringe from the part to the opposite temple.
        # Thickness tapers at the tips and towards the crown.
        parting = 0.002
        for i in range(6):
            f = i / 5
            if cut == 5:
                end_x = s * (0.089 + 0.004 * sin(6 * i))
                end_y = 1.66 - 0.085 * f
                pts = [
                    (parting, 1.746, -0.012),
                    (s * (0.055 - 0.046 * f), 1.746, 0.046),
                    (
                        s * (0.086 - 0.057 * f),
                        1.713 + 0.011 * (1 - f),
                        0.042 + 0.046 * f,
                    ),
                    (s * (0.098 - 0.049 * f), 1.682 - 0.014 * f, 0.022 + 0.084 * f),
                    (s * 0.089, 1.651 - 0.028 * f, 0.005 + 0.059 * f),
                    (end_x, end_y, -0.016 + 0.04 * f),
                ]
                lock(
                    pts,
                    [0.009, 0.017, 0.019, 0.014, 0.008, 0.0004],
                    axis=(s * 0.55, 0.8, 1),
                    shade=["fff4ee", "e4d6d2", "f8eee4"][i % 3],
                    depth=0.37,
                )
                continue
            tx = s * 0.09
            end_x = tx + (parting - tx) * (0.76 * f)
            end_y = 1.612 + 0.052 * f + 0.016 * sin(5 * i + s)
            if cut == 4:
                end_y -= 0.017 * f
            if cut == 1:
                end_y += 0.012
            pts = [
                (parting, 1.745, -0.032),
                (
                    parting + (tx - parting) * (0.51 - 0.52 * f),
                    1.756 + 0.008 * sin(3 * f),
                    0.026,
                ),
                (
                    parting + (tx - parting) * (0.87 - 0.69 * f),
                    1.722 + 0.012 * f,
                    0.069 + 0.027 * f,
                ),
                (
                    parting + (tx - parting) * (0.97 - 0.71 * f),
                    1.68 + 0.014 * f,
                    0.05 + 0.062 * f,
                ),
            ]
            pts.append((end_x, end_y, 0.117 - 0.072 * (end_x / 0.09) ** 2))
            lock(
                pts,
                [0.012, 0.026, 0.022, 0.014, 0.0003],
                axis=(s * 0.37, 0.9, 1),
                shade=["e7dfdb", "fffaf5", "f8e9e1"][i % 3],
                depth=0.55,
            )
    if cut == 6:
        m.loft(
            part,
            [
                (1.439, 0, -0.067, 0.066, 0.026),
                (1.463, 0, -0.061, 0.112, 0.054),
                (1.567, 0, -0.055, 0.102, 0.06),
                (1.667, 0, -0.043, 0.095, 0.062),
            ],
            "Head",
            "d4c4c5",
        )
    if cut == 3:
        for i in range(8):
            dx, dz = cos(i * pi / 4), sin(i * pi / 4)
            lock(
                [
                    (dx * 0.02, 1.626, -0.09),
                    (dx * 0.023, 1.59, -0.125 + dz * 0.017),
                    (dx * 0.045 + 0.012, 1.505, -0.153 + dz * 0.036),
                    (dx * 0.051 - 0.008, 1.412, -0.148 + dz * 0.035),
                    (
                        dx * 0.046 + 0.017,
                        1.324,
                        -0.172 + dz * 0.033,
                    ),
                    (
                        dx * 0.039 - 0.012,
                        1.232 + 0.038 * sin(i * 4),
                        -0.171 + dz * 0.022,
                    ),
                ],
                [0.012, 0.024, 0.032, 0.033, 0.021, 0.001],
                (dx, 0, dz),
                "Tail",
                ["dfd4d4", "fff7eb", "f6ece7"][i % 3],
                0.77,
            )
    if cut == 5:
        for i in range(8):
            dx, dz = cos(i * pi / 4), sin(i * pi / 4)
            lock(
                [
                    (0, 1.725, -0.062),
                    (0.044 * dx, 1.756, -0.063 + 0.038 * dz),
                    (0.037 * dx, 1.796, -0.061 + 0.032 * dz),
                    (0, 1.804, -0.056),
                ],
                [0.012, 0.023, 0.019, 0.011],
                (dx, 0, dz),
                depth=0.62,
            )
    if cut == 2:
        for i in range(17):
            a = i * 2.4
            x, z = 0.086 * sin(a), 0.093 * cos(a)
            y = 1.698 + 0.019 * sin(i * 3.3)
            lock(
                [
                    (0.4 * x, y + 0.04, 0.4 * z),
                    (x - 0.016, y + 0.019, z),
                    (x + 0.014, y, z + 0.007),
                    (x, y - 0.026, z + 0.014),
                    (x - 0.017, y - 0.041, z),
                ],
                [0.02, 0.029, 0.027, 0.02, 0.001],
                axis=(0, 0.3, 1),
                depth=0.88,
            )
