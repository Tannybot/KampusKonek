"""Facial planes, inset eyes and swept hair locks, in the head's rest space."""

from math import cos, pi, sin

import numpy as np
from mesh import blend, smooth
from motion import SIDES
from scipy.interpolate import PchipInterpolator


def face(m, female):
    # Chin, mandible, cheekbone, brow, temples and cranium. Interpolate the
    # contours independently so the jaw can taper without pinching the mouth.
    contours = np.array(
        [
            [1.496, 0.002, 0.073, 0.066],
            [1.500, 0.021, 0.085, 0.025],
            [1.511, 0.041, 0.091, -0.004],
            [1.528, 0.059, 0.095, -0.042],
            [1.548, 0.072, 0.096, -0.071],
            [1.585, 0.086, 0.096, -0.096],
            [1.61, 0.089, 0.095, -0.102],
            [1.642, 0.091, 0.099, -0.104],
            [1.678, 0.089, 0.096, -0.097],
            [1.706, 0.078, 0.082, -0.078],
            [1.73, 0.047, 0.052, -0.048],
            [1.743, 0.003, 0.003, -0.003],
        ]
    )
    if female:
        contours[1:6, 1] *= [0.84, 0.89, 0.91, 0.95, 0.99]
        contours[0:5, 0] += [0.005, 0.005, 0.004, 0.003, 0.002]
    profile = PchipInterpolator(contours[:, 0], contours[:, 1:])

    def relief(x, y):
        def bump(cx, cy, wx, wy):
            return np.exp(-(((abs(x) - cx) / wx) ** 2) - ((y - cy) / wy) ** 2)

        return (
            0.013 * bump(0, 1.582, 0.012, 0.036)
            + 0.012 * bump(0, 1.571, 0.012, 0.011)
            + 0.007 * bump(0.012, 1.568, 0.008, 0.007)
            + 0.005 * bump(0.04, 1.586, 0.026, 0.022)
            - 0.005 * bump(0.041, 1.613, 0.028, 0.015)
            + 0.004 * bump(0, 1.543, 0.029, 0.012)
        )

    def front(x, y):
        w, f, b = np.moveaxis(profile(y), -1, 0)
        return (
            (f + b) / 2
            + (f - b) / 2 * np.maximum(0, 1 - (x / w) ** 2) ** 0.38
            + relief(x, y)
        )

    def skin(xyz):
        x, y, z = np.moveaxis(xyz, -1, 0)
        cheek = np.exp(
            -(((abs(x) - 0.051) / 0.028) ** 2) - ((y - 1.587) / 0.017) ** 2
        ) * smooth(z, 0.03, 0.07)
        edge = 1 - 0.14 * smooth(y, 1.645, 1.695) - 0.09 * smooth(y, 1.534, 1.5)
        return (np.array([255, 255, 255]) - cheek[..., None] * [0, 24, 17]) * edge[
            ..., None
        ]

    ys = np.linspace(contours[0, 0], 1.743, 46)[:, None]
    width, f, b = np.moveaxis(profile(ys), -1, 0)
    a = np.linspace(-pi, pi, 81)
    x = width * np.sin(a)
    z = np.where(np.cos(a) >= 0, front(x, ys), (f + b) / 2 + (f - b) / 2 * np.cos(a))
    m.surface(
        "Skin", np.stack(np.broadcast_arrays(x, ys, z), -1), "Head", skin, wrap=True
    )
    m.loft(
        "Skin",
        [
            (1.405, 0, 0.001, 0.071, 0.066),
            (1.468, 0, 0, 0.057, 0.055),
            (1.515, 0, 0.002, 0.05, 0.051),
            (1.564, 0, -0.009, 0.054, 0.054),
        ],
        lambda x, y, z: blend("Chest", "Neck", smooth(y, 1.434, 1.51)),
        "f1dbd1",
    )
    for s, side in SIDES:
        m.loft(
            "Skin",
            [
                (1.564, s * 0.087, -0.006, 0.003, 0.004),
                (1.572, s * 0.09, -0.006, 0.011, 0.011),
                (1.600, s * 0.093, -0.011, 0.014, 0.013),
                (1.618, s * 0.093, -0.01, 0.011, 0.01),
                (1.624, s * 0.092, -0.01, 0.004, 0.004),
            ],
            "Head",
            "f6dacf",
            12,
        )
        m.sweep(
            "Skin",
            [
                (s * 0.096, 1.579, 0.004),
                (s * 0.101, 1.601, -0.001),
                (s * 0.095, 1.611, 0.001),
            ],
            [0.001, 0.004, 0.001],
            "Head",
            "c68b78",
            n=6,
        )
        # Eyelid art follows the curved socket. Both eyes share a blink joint.
        u, v = np.meshgrid(np.linspace(0, 1, 12), np.linspace(0, 1, 8))
        x = s * (0.011 + u * 0.054)
        y = 1.612 + (v - 0.5) * (0.035 if female else 0.031) + 0.003 * (u - 0.5)
        z = front(x, y) + 0.0015 + 0.002 * np.sin(u * pi) * np.sin(v * pi)
        m.print_patch(
            np.stack((x, y, z), -1), "Eyes", (320 * (s > 0), 0, 320, 185), flip=s < 0
        )
        pts = [
            (s * x, y, front(x, y) + 0.0018)
            for x, y in [(0.016, 1.638), (0.031, 1.642), (0.051, 1.643), (0.067, 1.635)]
        ]
        m.sweep(
            "Features",
            pts,
            [0.0012, 0.0029 if female else 0.004, 0.0028, 0.00025],
            "Head",
            "362329",
            depth=0.52,
            n=7,
            steps=13,
        )
        m.sweep(
            "Features",
            [
                (s * x, y, front(x, y) + 0.00065)
                for x, y in [(0.006, 1.562), (0.009, 1.563), (0.012, 1.563)]
            ],
            [0.0002, 0.00095, 0.00015],
            "Head",
            "9c5c50",
            n=5,
        )
    u, v = np.meshgrid(np.linspace(-1, 1, 17), np.linspace(0, 1, 6))
    x, y = u * 0.025, 1.534 + v * 0.016
    m.print_patch(np.stack((x, y, front(x, y) + 0.001), -1), "Head", (0, 193, 240, 80))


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

    for s, side in SIDES:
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
        if short:
            continue
        # Lay a continuous curved fringe from the part to the opposite temple.
        # Thickness tapers at the tips and towards the crown.
        parting = -0.039 if cut == 0 else 0.002
        for i in range(6):
            f = i / 5
            if tied:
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
            wide = cut == 0 and s > 0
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
            if wide:
                pts[2] = (0.073 - 0.094 * f, 1.722 + 0.006 * f, 0.065 + 0.029 * f)
                pts[3] = (0.091 - 0.093 * f, 1.667 + 0.019 * f, 0.052 + 0.069 * f)
                end_x += 0.017 * f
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
                    (dx * 0.032, 1.515, -0.148 + dz * 0.022),
                    (dx * 0.03 + 0.007, 1.422, -0.154 + dz * 0.022),
                    (
                        dx * 0.02 - 0.012,
                        1.339 + 0.023 * sin(i * 4),
                        -0.171 + dz * 0.022,
                    ),
                ],
                [0.012, 0.024, 0.025, 0.021, 0.001],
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
