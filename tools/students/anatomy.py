"""Fit the CC0 MakeHuman hm08 mesh sections to the shared student bind pose."""

from pathlib import Path

import numpy as np
from mesh import blend, smooth, unit
from motion import SIDES
from scipy.spatial import Delaunay

with np.load(Path(__file__).with_name("hm08.npz")) as source:
    HEAD, SKULL = source["head"], source["skull"]
    ARM, SLEEVE = source["arm"], source["sleeve"]


def triangles(quads):
    return np.vstack((quads[:, [0, 1, 2]], quads[:, [0, 2, 3]]))


def arms(m, female, arm_weights):
    # Convert the bent hm08 arm into the straight bind pose in two local frames.
    # Keep the sculpted knuckles and nails, curling the fingers toward the palm.
    elbow = np.array([3.129, 3.493, 0.132])
    wrist = np.array([4.312, 2.452, 1.757])
    upper = unit(elbow - [1.677, 5.246, 0.146])
    lower = unit(wrist - elbow)
    thumb = unit(np.cross(lower, [0.777, 0.603, -0.179]))
    size = 0.092 if female else 0.1

    def fit(axis, front, length, forearm=False):
        across = unit(np.cross(front, axis))
        local = ARM - elbow
        t = (local @ axis) / length
        if forearm:
            along = 0.254 * np.minimum(1, t) + size * length * np.maximum(0, t - 1)
            x = (
                0.222
                + 0.016 * t
                + 0.011 * smooth(t, 0.94, 1.4)
                - 0.016 * smooth(t, 1.43, 1.74)
            )
            z = -0.005 + 0.029 * np.minimum(1, t)
        else:
            along = 0.291 * t
            x = 0.222 + 0.031 * t
            z = -0.005 - 0.005 * t
        return np.column_stack(
            (x + size * (local @ across), 1.108 - along, z + size * (local @ front))
        )

    # Carry the forearm's roll into the biceps without a twist at the elbow.
    lateral = unit(np.cross(thumb, lower))
    front = unit(np.cross(upper, lateral))
    a = fit(upper, front, np.linalg.norm(elbow - [1.677, 5.246, 0.146]))
    b = fit(lower, thumb, np.linalg.norm(wrist - elbow), forearm=True)
    mix = smooth((ARM - elbow) @ unit(lower + upper), -0.6, 0.6)[:, None]
    points = a + (b - a) * mix
    faces = triangles(SLEEVE)
    faces = faces[np.min(points[faces, 1], axis=1) < 1.242]
    ids, faces = np.unique(faces, return_inverse=True)
    faces = faces.reshape(-1, 3)
    points = points[ids]
    x, y, z = points.T
    uv = np.column_stack((np.arctan2(x - 0.23, z) / (2 * np.pi) + 0.5, y - 0.5))
    shade = smooth(y, 1.15, 1.22)[:, None]
    tint = [255, 250, 246] - shade * [40, 47, 52]
    for s, side in SIDES:
        m.indexed(
            "Skin",
            points * [s, 1, 1],
            faces if s > 0 else faces[:, ::-1],
            arm_weights(side),
            tint,
            uv,
        )


def skull(m, female, front, skin):
    x, y, z = HEAD.T
    # Preserve the ears, back of the head, jaw and continuous neck topology.
    neck = smooth(y, 6.51, 6.03) * smooth(z, 0.94, 0.69)
    jaw = smooth(y, 6.96, 6.22)
    width = 0.122 - (0.013 if female else 0.004) * jaw
    coords = np.column_stack(
        (
            x * width * (1 - 0.24 * neck),
            1.5 + (y - 6.16) * 0.103 - 0.014 * neck,
            (z - 0.55) * 0.105 + 0.029 * neck,
        )
    )
    # Straighten the imported forward neck under the larger stylized jaw.
    height = coords[:, 1]
    neck_zone = smooth(y, 6.75, 6.2) * smooth(z, 0.98, 0.72)
    angle = np.arctan2(x, z - 0.24)
    width = (0.044 if female else 0.049) + 0.017 * smooth(y, 6.13, 5.75)
    coords[:, 0] += neck_zone * (width * np.sin(angle) - coords[:, 0])
    coords[:, 2] += neck_zone * (width * np.cos(angle) - coords[:, 2])
    height -= 0.048 * smooth(y, 5.99, 5.79)
    edges = np.concatenate([SKULL[:, [i, (i + 1) % 4]] for i in range(4)])
    pairs, counts = np.unique(np.sort(edges, axis=1), axis=0, return_counts=True)
    boundary = np.unique(pairs[counts == 1])
    rim = boundary[z[boundary] > 0.73]
    # Re-topologize the open front on a disk, welding its boundary to the
    # imported mesh. Sample more densely around the eyes, nose and lips.
    center = np.array([0, 1.616])
    radii = np.array([0.082, 0.115])
    ring = unit((coords[rim, :2] - center) / radii)
    u, v = np.meshgrid(np.linspace(-1, 1, 47), np.linspace(-1, 1, 67))
    fill = np.column_stack((u.ravel(), v.ravel()))
    disk = np.vstack((ring, fill[np.linalg.norm(fill, axis=1) < 0.95]))
    xy = center + disk * radii
    xy[:, 0] *= 1 - (0.17 if female else 0.1) * smooth(xy[:, 1], 1.59, 1.51)
    patch = np.column_stack((xy, front(*xy.T)))
    coords[rim] = patch[: len(rim)]
    indices = np.r_[rim, len(coords) : len(coords) + len(disk) - len(rim)]
    points = np.vstack((coords, patch[len(rim) :]))
    faces = np.vstack((triangles(SKULL), indices[Delaunay(disk).simplices]))
    # Relax the joint between the two edge flows and the lower neck.
    a, b = np.vstack([faces[:, [i, (i + 1) % 3]] for i in range(3)]).T
    count = np.bincount(a, minlength=len(points))[:, None]
    strength = np.zeros(len(points))
    strength[np.unique(b[np.isin(a, rim)])] = 0.34
    strength[rim] = 0.6
    strength[: len(coords)] = np.maximum(strength[: len(coords)], 0.4 * neck_zone)
    for _ in range(4):
        total = np.zeros_like(points)
        np.add.at(total, a, points[b])
        points += strength[:, None] * (total / np.maximum(count, 1) - points)

    def bind(x, y, z):
        if y < 1.48:
            return blend("Chest", "Neck", smooth(y, 1.43, 1.48))
        chin = smooth(z, 0.021, 0.046) * smooth(y, 1.48, 1.5)
        return blend("Neck", "Head", max(chin, smooth(y, 1.48, 1.532)))

    uv = np.clip((points[:, :2] - [-0.12, 1.4]) / [0.24, 0.36], 0, 1)
    m.indexed("Skin", points, faces, bind, skin(points), uv)
