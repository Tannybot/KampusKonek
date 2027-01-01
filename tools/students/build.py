"""Rebuild from the repository root with python tools/students/build.py."""

import subprocess
from functools import cache
from pathlib import Path

import numpy as np
from anatomy import arms
from head import face, hair
from mesh import PUBLIC
from motion import SIDES, animations, skeleton
from tailor import Student, arm_weights, bottoms, insignia, top

PRINT = Path(__file__).with_name("print.mjs")


@cache
def hair_print():
    return subprocess.check_output(["node", str(PRINT), "--hair"])


def student(female=False, library=False):
    m = Student()
    skeleton(m)
    m.textures["SNSU"] = (PUBLIC / "snsu-seal.png").read_bytes()
    m.textures["Strands"] = hair_print()
    m.materials.update(
        Cloth=("ffffff", 0.86, None),
        Leather=("ffffff", 0.31, None),
        Hair=("452a27" if female else "231e2c", 0.51, "Strands"),
        Seal=("ffffff", 0.91, "SNSU"),
    )
    if library:
        m.materials["Dye"] = ("067354", 0.83, None)
        return m
    m.textures["Details"] = subprocess.check_output(
        ["node", str(PRINT)] + (["--female"] if female else [])
    )
    m.materials.update(
        Skin=("f2b388", 0.71, None),
        Features=("ffffff", 0.85, None),
        Print=("ffffff", 0.79, "Details"),
    )
    face(m, female)
    hair(m, 3 if female else 0)
    arms(m, female, arm_weights)
    front = top(m, female)
    insignia(m, female, front)
    bottoms(m, female)
    animations(m)
    m.save("female.glb" if female else "male.glb")


def wardrobe():
    # Shared fitting library. Named meshes are rebound individually in Three.
    m = student(library=True)
    for cut in range(8):
        hair(m, cut)
    bottoms(m, False, "_Pants")
    for outfit in range(5):
        suffix = "_Top" + str(outfit)
        front = top(m, False, "Dye" + suffix, outfit)
        if outfit == 2:
            m.loft(
                "Dye" + suffix,
                [
                    (1.245, 0, -0.11, 0.051, 0.042),
                    (1.317, 0, -0.114, 0.118, 0.064),
                    (1.392, 0, -0.062, 0.142, 0.119),
                    (1.459, 0, -0.041, 0.118, 0.087),
                ],
                "Chest",
                "d2d5df",
            )
        if outfit in (0, 3):
            m.loft(
                "Cloth" + suffix,
                [(0.865, 0, 0, 0.195, 0.137), (0.902, 0, 0, 0.196, 0.137)],
                "Hips",
                "17263a",
            )
            m.loft(
                "Cloth" + suffix,
                [(0.878, 0, 0, 0.196, 0.138), (0.887, 0, 0, 0.197, 0.138)],
                "Hips",
            )
        if outfit == 3:
            for s, _ in SIDES:
                m.sweep(
                    "Cloth" + suffix,
                    [
                        (s * 0.044, 1.456, 0.056),
                        (s * 0.113, 1.444, 0.041),
                        (s * 0.198, 1.421, 0.04),
                        (s * 0.251, 1.37, 0.05),
                    ],
                    0.008,
                    "Chest",
                    "ffbf45",
                )
        x, y = np.meshgrid(np.linspace(0.066, 0.132, 8), np.linspace(1.246, 1.312, 6))
        m.surface("Seal" + suffix, np.stack((x, y, front(x, y) + 0.004), -1), "Chest")
    for s, _ in SIDES:
        a = np.linspace(0, np.pi * 2, 16)
        m.sweep(
            "Leather_Glasses",
            [
                (s * (0.04 + 0.033 * np.cos(t)), 1.612 + 0.023 * np.sin(t), 0.118)
                for t in a
            ],
            0.0025,
            "Head",
            "232535",
            steps=24,
            n=6,
        )
        m.sweep(
            "Leather_Glasses",
            [
                (s * 0.072, 1.62, 0.118),
                (s * 0.093, 1.62, 0.06),
                (s * 0.092, 1.61, -0.02),
            ],
            0.0026,
            "Head",
            "232535",
            axis=(0, 1, 0),
        )
        m.loft(
            "Dye_Phones",
            [
                (1.547, s * 0.105, 0, 0.009, 0.016),
                (1.562, s * 0.105, 0, 0.026, 0.038),
                (1.613, s * 0.105, 0, 0.026, 0.042),
                (1.626, s * 0.105, 0, 0.012, 0.015),
            ],
            "Head",
        )
    m.sweep(
        "Leather_Glasses",
        [(-0.009, 1.616, 0.118), (0, 1.618, 0.119), (0.009, 1.616, 0.118)],
        0.0025,
        "Head",
        "232535",
    )
    m.sweep(
        "Leather_Phones",
        [
            (0.117, 1.605, 0),
            (0.096, 1.726, 0),
            (0, 1.785, 0),
            (-0.096, 1.726, 0),
            (-0.117, 1.605, 0),
        ],
        0.015,
        "Head",
        "1f2538",
        steps=24,
    )
    m.loft(
        "Dye_Cap",
        [
            (1.657, 0, 0, 0.11, 0.124),
            (1.7, 0, 0, 0.108, 0.123),
            (1.75, 0, 0, 0.093, 0.098),
            (1.788, 0, 0, 0.039, 0.04),
            (1.791, 0, 0, 0.002, 0.002),
        ],
        "Head",
    )
    m.loft(
        "Dye_Cap",
        [
            (1.654, 0, 0.104, 0.096, 0.075),
            (1.663, 0, 0.104, 0.096, 0.075),
            (1.665, 0, 0.104, 0.002, 0.002),
        ],
        "Head",
    )
    m.save("wardrobe.glb")


if __name__ == "__main__":
    student()
    student(True)
    wardrobe()
