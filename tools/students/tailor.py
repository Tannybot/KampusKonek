"""Uniform pattern pieces, garment weights and footwear."""

from math import pi

import numpy as np
from mesh import Model, blend, smooth
from motion import SIDES
from scipy.interpolate import PchipInterpolator

WHITE, GREEN, TRIM = "f8faff", "418e65", "16714f"


class Student(Model):
    def print_patch(self, grid, bone, region, flip=False, part="Print"):
        x, y, w, h = region
        rows, cols, _ = grid.shape
        uv = np.stack(
            np.meshgrid(
                np.linspace(x, x + w, cols) / 1024, np.linspace(y + h, y, rows) / 512
            ),
            -1,
        )
        self.surface(part, grid, bone, uv=uv, flip=flip)


def trunk(x, y, z):
    if y < 1.08:
        return blend("Hips", "Spine", smooth(y, 0.924, 1.08))
    return blend("Spine", "Chest", smooth(y, 1.08, 1.264))


def arm_weights(side):
    def arm(x, y, z):
        if y > 1.297:
            return blend("Chest", "UpperArm" + side, smooth(abs(x), 0.128, 0.214))
        if y > 0.973:
            return blend("Forearm" + side, "UpperArm" + side, smooth(y, 1.048, 1.166))
        return blend("Hand" + side, "Forearm" + side, smooth(y, 0.824, 0.899))

    return arm


def arms(m, female):
    for s, side in SIDES:
        rows = [
            (0.762, 0.232, 0.033, 0.011, 0.026),
            (0.777, 0.236, 0.032, 0.019, 0.036),
            (0.814, 0.239, 0.029, 0.024, 0.041),
            (0.852, 0.238, 0.024, 0.022, 0.029),
            (0.9, 0.235, 0.019, 0.026, 0.033),
            (0.97, 0.231, 0.011, 0.032, 0.04),
            (1.034, 0.227, 0.003, 0.04, 0.046),
            (1.08, 0.223, -0.001, 0.039, 0.042),
            (1.106, 0.222, -0.006, 0.036, 0.041),
            (1.129, 0.222, -0.003, 0.037, 0.041),
            (1.185, 0.218, 0, 0.043, 0.048),
            (1.21, 0.216, 0.002, 0.043, 0.048),
            (1.22, 0.215, 0.002, 0.041, 0.046),
        ]
        m.loft(
            "Skin",
            [(y, s * x, z, w * (0.92 if female else 1), d) for y, x, z, w, d in rows],
            arm_weights(side),
            n=16,
        )
        for j, length in enumerate([0.07, 0.078, 0.071, 0.053]):
            z = 0.058 - 0.016 * j
            m.sweep(
                "Skin",
                [
                    (s * 0.236, 0.79, z),
                    (s * 0.231, 0.768, z),
                    (s * 0.22, 0.777 - length * 0.64, z + 0.002),
                    (s * 0.208, 0.777 - length, z + 0.006),
                ],
                [0.0105, 0.009, 0.008, 0.0035],
                "Hand" + side,
                n=7,
                steps=7,
            )
        m.sweep(
            "Skin",
            [
                (s * 0.229, 0.83, 0.052),
                (s * 0.218, 0.807, 0.068),
                (s * 0.207, 0.78, 0.073),
                (s * 0.201, 0.77, 0.071),
            ],
            [0.014, 0.014, 0.01, 0.004],
            "Hand" + side,
            n=8,
        )


def top(m, female, part="Cloth", casual=None):
    blouse = female and casual is None
    base = 1.018 if blouse else 0.865
    rows = [
        (base, 0.146 if blouse else 0.192, 0.105 if blouse else 0.132),
        (base + 0.019, 0.148 if blouse else 0.194, 0.107 if blouse else 0.134),
    ]
    if not blouse:
        rows += [(0.945, 0.188, 0.128), (1.01, 0.177, 0.122)]
    rows += [
        (1.061, 0.147 if blouse else 0.169, 0.105 if blouse else 0.116),
        (1.092, 0.148 if blouse else 0.172, 0.107 if blouse else 0.118),
        (1.16, 0.16 if blouse else 0.176, 0.111 if blouse else 0.119),
        (1.231, 0.177 if blouse else 0.184, 0.128 if blouse else 0.124),
        (1.286, 0.180 if blouse else 0.19, 0.132 if blouse else 0.127),
        (1.356, 0.18 if blouse else 0.196, 0.112 if blouse else 0.116),
        (1.399, 0.181 if blouse else 0.192, 0.092),
        (1.427, 0.152, 0.077),
        (1.455, 0.094, 0.063),
        (1.465, 0.058, 0.056),
    ]
    profile = PchipInterpolator(np.array(rows)[:, 0], np.array(rows)[:, 1:])

    def fold(x, y):
        bias = smooth(y, 1.3, 1.08) * smooth(y, base, base + 0.11)
        return 0.005 * bias * (
            np.sin(79 * x + 18 * y) + 0.68 * np.sin(66 * x - 43 * y)
        ) + 0.0025 * smooth(abs(x), 0.084, 0.164) * np.sin(
            y * 69 - abs(x) * 42
        ) * smooth(y, 1.36, 1.29)

    def front(x, y):
        w, d = np.moveaxis(profile(np.clip(y, base, 1.465)), -1, 0)
        return d * np.maximum(0.01, 1 - (x / w) ** 2) ** 0.5 + fold(x, y)

    def drape(xyz, a, y):
        x = xyz[..., 0]
        xyz[..., 2] += fold(x, y) * np.cos(a)
        xyz[..., 1] += (
            0.01 * np.sin(3 * a) ** 2 * smooth(y, 0.956, 0.86)
            - 0.066 * smooth(y, 1.4, 1.465) * np.maximum(0, np.cos(a)) ** 9
        )
        return xyz

    def cotton(xyz):
        x, y, z = np.moveaxis(xyz, -1, 0)
        underarm = smooth(abs(x), 0.116, 0.179) * np.exp(-(((y - 1.264) / 0.093) ** 2))
        under_collar = smooth(z, 0.025, 0.078) * np.exp(-(((y - 1.39) / 0.026) ** 2))
        hem = smooth(y, base + 0.018, base)
        shade = 0.12 * underarm + 0.11 * under_collar + 0.04 * hem
        return np.array([249, 251, 255]) - shade[..., None] * [255, 215, 150]

    # Avoid nearly coincident rings which would leave visible shading seams.
    stations = np.array(rows)[:, 0]
    extra = [
        y for y in np.linspace(base, 1.465, 24) if np.min(abs(stations - y)) > 0.008
    ]
    ys = sorted([*stations, *extra])
    m.loft(
        part,
        [(y, 0, 0, *profile(y)) for y in ys],
        trunk,
        "ffffff" if casual is not None else cotton,
        44,
        drape,
    )
    for s, side in SIDES:
        w = arm_weights(side)
        sleeve = [
            (1.196, s * 0.219, 0, 0.06, 0.069),
            (1.201, s * 0.219, 0, 0.063, 0.071),
            (1.22, s * 0.217, 0, 0.062, 0.071),
            (1.224, s * 0.217, 0, 0.061, 0.07),
            (1.28, s * 0.209, 0, 0.064, 0.077),
            (1.35, s * 0.198, 0, 0.071, 0.088),
            (1.39, s * 0.184, 0, 0.073, 0.084),
            (1.418, s * 0.17, 0, 0.065, 0.065),
            (1.437, s * 0.154, 0, 0.035, 0.041),
            (1.442, s * 0.14, 0, 0.009, 0.014),
        ]
        if casual in (0, 2, 3):
            sleeve = [
                (0.857, s * 0.238, 0.024, 0.033, 0.04),
                (0.871, s * 0.238, 0.024, 0.037, 0.043),
                (0.902, s * 0.235, 0.022, 0.038, 0.044),
                (0.918, s * 0.234, 0.019, 0.046, 0.051),
                (1.041, s * 0.227, 0, 0.054, 0.06),
                (1.115, s * 0.222, -0.005, 0.052, 0.057),
            ] + sleeve[2:]
        name = "Cloth_Sleeves" if casual == 0 else part
        m.loft(name, sleeve, w, n=20)
        if blouse:
            m.loft(
                part,
                [
                    (1.218, s * 0.217, 0, 0.063, 0.072),
                    (1.222, s * 0.217, 0, 0.063, 0.072),
                ],
                w,
                TRIM,
                20,
            )
        if casual is not None:
            continue
        m.loft(
            part,
            [(1.195, s * 0.219, 0, 0.047, 0.054), (1.196, s * 0.219, 0, 0.06, 0.069)],
            w,
            "e1e5ef",
            20,
        )
    if casual in (2, 4):
        return front
    # Placket and collar are shaped independently of the shirt body.
    u, v = np.meshgrid(np.linspace(-1, 1, 4), np.linspace(base + 0.003, 1.402, 26))
    m.surface(
        part, np.stack((0.010 * u, v, front(0.010 * u, v) + 0.002), -1), trunk, "eef2fa"
    )

    def neckline(xyz, a, y):
        xyz[..., 1] -= 0.069 * np.maximum(0, np.cos(a)) ** 6
        return xyz

    m.loft(
        part,
        [
            (1.441, 0, 0, 0.082, 0.075),
            (1.463, 0, 0, 0.078, 0.07),
            (1.473, 0, 0, 0.066, 0.062),
            (1.475, 0, 0, 0.054, 0.054),
        ],
        "Chest",
        "e7ecf6",
        36,
        neckline,
    )
    for s, _ in SIDES:
        u, v = np.meshgrid(np.linspace(0, 1, 7), np.linspace(0, 1, 6))
        x = s * ((1 - v) * (0.003 + u * 0.105) + v * (0.027 + u * 0.054))
        y = (1 - v) * (1.391 - 0.033 * u) + v * (1.429 + 0.036 * u)
        z = front(x, y) + 0.012 + 0.016 * (1 - v) * u + 0.012 * np.sin(pi * u)
        m.surface(part, np.stack((x, y, z), -1), "Chest", "eef2fc", flip=s < 0)
    return front


def insignia(m, female, front):
    cx, cy = (0.103, 1.31) if female else (0.098, 1.232)
    if not female:
        u, v = np.meshgrid(np.linspace(-1, 1, 11), np.linspace(0, 1, 9))
        x = cx + 0.054 * u
        y = 1.171 + 0.013 * abs(u) + v * (0.128 - 0.013 * abs(u))
        m.surface("Cloth", np.stack((x, y, front(x, y) + 0.0038), -1), trunk, "f0f4fb")
        for yy, tint in [(1.298, TRIM), (1.285, "d9dfed")]:
            m.sweep(
                "Cloth",
                [(x, yy, front(x, yy) + 0.004) for x in np.linspace(0.044, 0.152, 8)],
                0.0017,
                trunk,
                tint,
                n=5,
            )
        for y in np.arange(0.91, 1.41, 0.093):
            z = front(0, y) + 0.004
            m.loft(
                "Cloth",
                [
                    (y - 0.005, 0, z, 0.002, 0.002),
                    (y, 0, z, 0.0055, 0.004),
                    (y + 0.005, 0, z, 0.002, 0.002),
                ],
                trunk,
                "d3d9e7",
                10,
            )
    u, v = np.meshgrid(np.linspace(-1, 1, 11), np.linspace(-1, 1, 11))
    x, y = cx + 0.035 * u, cy + 0.037 * v
    m.surface(
        "Seal", np.stack((x, y, front(x, y) + (0.003 if female else 0.006)), -1), trunk
    )
    if female:
        # Both white chevrons follow the face of the hanging tie.
        u, v = np.meshgrid(np.linspace(-1, 1, 11), np.linspace(0, 1, 20))
        for lo, hi, col in [
            (0, 0.042, GREEN),
            (0.042, 0.077, WHITE),
            (0.077, 0.112, GREEN),
            (0.112, 0.148, WHITE),
            (0.148, 1, GREEN),
        ]:
            t = lo + (hi - lo) * v
            x = u * (0.048 - 0.033 * t)
            y = 1.014 + 0.366 * t + 0.036 * abs(u) * (1 - t)
            z = front(x, y) + 0.011 + 0.017 * (1 - t) ** 3
            m.surface("Cloth", np.stack((x, y, z), -1), trunk, col)
        m.loft(
            "Cloth",
            [
                (1.349, 0, 0.131, 0.013, 0.01),
                (1.378, 0, 0.124, 0.025, 0.018),
                (1.388, 0, 0.121, 0.021, 0.017),
            ],
            "Chest",
            GREEN,
            14,
        )
    for sign, _ in SIDES:
        t, u = np.meshgrid(np.linspace(0, 1, 21), np.linspace(-1, 1, 5))
        x = sign * (0.006 + 0.068 * t + 0.011 * u)
        y = 1.192 + 0.237 * t - 0.003 * u
        z = front(x, y) + 0.01 + (0.021 if female else 0.008) * (1 - t)
        region = (3, 406, 762, 84) if sign > 0 else (3, 299, 762, 84)
        grid = np.stack((x, y, z), -1)
        m.print_patch(
            grid[::-1] if sign > 0 else grid[::-1, ::-1],
            trunk,
            region,
            flip=False,
            part="Print_ID",
        )
    # Webbing, clasp, metal ring, card sleeve and printed student card.
    m.loft(
        "Cloth",
        [
            (1.104, 0, 0.159, 0.01, 0.004),
            (1.155, 0, 0.157, 0.012, 0.005),
            (1.172, 0, 0.155, 0.017, 0.007),
            (1.204, 0, 0.151, 0.014, 0.006),
        ],
        "Badge",
        "173844",
        12,
    )
    m.loft(
        "Cloth",
        [(1.145, 0, 0.159, 0.016, 0.009), (1.176, 0, 0.156, 0.016, 0.01)],
        "Badge",
        "222631",
        10,
    )
    a = np.linspace(0, 2 * pi, 12)
    m.sweep(
        "Cloth",
        [(0.009 * np.sin(t), 1.10 + 0.011 * np.cos(t), 0.161) for t in a],
        0.0019,
        "Badge",
        "ced6de",
        n=5,
        steps=14,
    )
    x, y = np.meshgrid([-0.034, 0.034], [0.984, 1.092])
    m.print_patch(
        np.stack((x, y, np.full_like(x, 0.164)), -1),
        "Badge",
        (788, 128, 224, 356),
        part="Print_ID",
    )
    m.surface(
        "Seal",
        np.array(
            [
                [[0.005, 1.04, 0.165], [0.028, 1.04, 0.165]],
                [[0.005, 1.063, 0.165], [0.028, 1.063, 0.165]],
            ]
        ),
        "Badge",
    )


def bottoms(m, female, suffix=""):
    cloth, shoes = "Cloth" + suffix, "Leather" + suffix
    if female:

        def skirt(x, y, z):
            leg = smooth(y, 0.936, 0.713)
            left = smooth(x, -0.068, 0.068)
            knee = 0.5 * smooth(y, 0.59, 0.45)
            return {
                "Hips": 1 - leg,
                "ThighL": left * leg * (1 - knee),
                "ThighR": (1 - left) * leg * (1 - knee),
                ("ShinL" if x >= 0 else "ShinR"): knee * leg,
            }

        def pleats(xyz, a, y):
            # Two inset kick pleats widen towards the knee.
            angle = abs(a)
            fall = smooth(y, 0.77, 0.486)
            recess = np.exp(-(((angle - 0.91) / 0.066) ** 2)) + 0.68 * np.exp(
                -(((angle - 1.08) / 0.058) ** 2)
            )
            xyz[..., 2] -= fall * recess * 0.029
            xyz[..., 2] += fall * np.sin(a * 12) * 0.003
            return xyz

        def fabric(xyz):
            x, y, z = np.moveaxis(xyz, -1, 0)
            shadows = (
                smooth(y, 0.73, 0.48)
                * np.exp(-(((abs(x) - 0.16) / 0.014) ** 2))
                * smooth(z, 0.01, 0.05)
            )
            seam = np.exp(-(((y - 0.504) / 0.003) ** 2))
            return (1 - 0.20 * shadows - 0.09 * seam)[..., None] * [70, 148, 106]

        m.loft(
            cloth,
            [
                (y, 0, 0, r, d)
                for y, r, d in [
                    (0.472, 0.203, 0.153),
                    (0.479, 0.203, 0.153),
                    (0.504, 0.202, 0.152),
                    (0.544, 0.201, 0.149),
                    (0.614, 0.198, 0.146),
                    (0.71, 0.193, 0.139),
                    (0.797, 0.188, 0.135),
                    (0.874, 0.185, 0.128),
                    (0.925, 0.176, 0.123),
                    (0.98, 0.161, 0.118),
                    (1.036, 0.153, 0.11),
                    (1.058, 0.15, 0.109),
                ]
            ],
            skirt,
            fabric,
            112,
            pleats,
        )
        m.loft(
            cloth,
            [
                (1.021, 0, 0, 0.16, 0.116),
                (1.052, 0, 0, 0.156, 0.114),
                (1.057, 0, 0, 0.151, 0.108),
            ],
            trunk,
            "267652",
            32,
        )
    else:
        m.loft(
            cloth,
            [
                (0.806, 0, 0, 0.072, 0.08),
                (0.841, 0, -0.002, 0.156, 0.11),
                (0.91, 0, -0.002, 0.177, 0.12),
                (1.001, 0, 0, 0.158, 0.107),
            ],
            "Hips",
            "222430",
            28,
        )
    for s, side in SIDES:

        def leg(x, y, z, side=side):
            if y > 0.785:
                return blend("Thigh" + side, "Hips", smooth(y, 0.81, 0.976))
            if y < 0.23:
                return blend("Foot" + side, "Shin" + side, smooth(y, 0.07, 0.164))
            return blend("Shin" + side, "Thigh" + side, smooth(y, 0.429, 0.569))

        if female:
            # The stocking-free leg ends inside the skirt's weighted hem.
            m.loft(
                "Skin_Legs",
                [
                    (y, s * 0.094, z, w, d)
                    for y, z, w, d in [
                        (0.075, 0.098, 0.028, 0.044),
                        (0.088, 0.058, 0.036, 0.071),
                        (0.12, 0.009, 0.035, 0.049),
                        (0.155, 0.001, 0.028, 0.034),
                        (0.205, -0.003, 0.028, 0.038),
                        (0.28, -0.011, 0.038, 0.046),
                        (0.357, -0.014, 0.049, 0.057),
                        (0.395, -0.009, 0.05, 0.056),
                        (0.451, 0, 0.044, 0.05),
                        (0.48, 0.002, 0.046, 0.054),
                        (0.5, 0.004, 0.049, 0.056),
                        (0.53, 0.002, 0.05, 0.055),
                        (0.562, 0, 0.051, 0.055),
                    ]
                ],
                leg,
                n=20,
            )
        else:

            def crease(xyz, a, y):
                xyz[..., 2] += 0.005 * np.cos(a * 4) * np.cos(a)
                xyz[..., 2] += 0.006 * np.sin(95 * y + 2 * a) * smooth(y, 0.54, 0.42)
                return xyz

            m.loft(
                cloth,
                [
                    (y, s * x, 0, w, d)
                    for y, x, w, d in [
                        (0.085, 0.094, 0.069, 0.079),
                        (0.091, 0.094, 0.071, 0.081),
                        (0.129, 0.094, 0.071, 0.082),
                        (0.154, 0.094, 0.067, 0.074),
                        (0.187, 0.094, 0.07, 0.076),
                        (0.26, 0.094, 0.068, 0.073),
                        (0.379, 0.094, 0.067, 0.075),
                        (0.445, 0.094, 0.066, 0.072),
                        (0.479, 0.094, 0.066, 0.073),
                        (0.505, 0.094, 0.071, 0.076),
                        (0.544, 0.094, 0.07, 0.078),
                        (0.653, 0.09, 0.077, 0.088),
                        (0.745, 0.089, 0.084, 0.098),
                        (0.804, 0.085, 0.088, 0.104),
                        (0.87, 0.079, 0.092, 0.111),
                        (0.935, 0.078, 0.086, 0.105),
                    ]
                ],
                leg,
                "20222e",
                24,
                crease,
            )
        foot = "Foot" + side
        # Section the shoe from heel to toe, with a raised arch and tapered vamp.
        profile = [
            (-0.071, 0.009, 0.054, 0.084),
            (-0.062, 0.033, 0.045, 0.111),
            (-0.039, 0.044, 0.042, 0.119),
            (0.002, 0.045, 0.039, 0.114),
            (0.038, 0.044, 0.026, 0.102),
            (0.072, 0.048, 0.009, 0.09),
            (0.104, 0.052, 0.005, 0.074),
            (0.144, 0.05, 0.004, 0.062),
            (0.178, 0.042, 0.007, 0.054),
            (0.198, 0.027, 0.012, 0.045),
            (0.204, 0.005, 0.018, 0.035),
        ]
        for sole in [False, True]:
            grid = []
            for z, w, lo, hi in profile:
                if not female:
                    lo = min(lo, 0.016)
                    hi += 0.01
                if sole:
                    hi, lo = lo + 0.012, max(0, lo - 0.006)
                    w += 0.003
                a = np.linspace(-pi, pi, 19)
                grid.append(
                    np.stack(
                        (
                            s * 0.094 + w * np.sin(a),
                            lo + (hi - lo) * (0.5 + 0.5 * np.cos(a)),
                            np.full_like(a, z),
                        ),
                        -1,
                    )
                )
            m.surface(
                shoes, grid, foot, "171722" if sole else "252432", wrap=True, flip=True
            )
        m.loft(
            shoes,
            [
                (
                    0.001,
                    s * 0.094,
                    -0.031,
                    0.017 if female else 0.041,
                    0.024 if female else 0.039,
                ),
                (
                    0.015,
                    s * 0.094,
                    -0.031,
                    0.017 if female else 0.041,
                    0.024 if female else 0.039,
                ),
                (0.058, s * 0.094, -0.03, 0.036, 0.035),
            ],
            foot,
            "141523",
            16,
        )
        if not female:
            for j in range(4):
                y, z = 0.122 - j * 0.006, 0.016 + j * 0.016
                m.sweep(
                    shoes,
                    [
                        (s * 0.094 + x, y - abs(x) * 0.39, z + x * 0.14)
                        for x in [-0.032, 0, 0.032]
                    ],
                    0.0024,
                    foot,
                    "444357",
                    n=5,
                )
