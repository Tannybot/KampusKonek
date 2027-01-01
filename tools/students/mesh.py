"""Small indexed surface builder and glTF 2.0 writer. Metres, Y up, +Z forward."""

import json
import struct
from collections import defaultdict
from pathlib import Path

import numpy as np
from scipy.interpolate import CubicSpline
from scipy.spatial.transform import Rotation

PUBLIC = Path(__file__).resolve().parents[2] / "apps/web/public"
HEAD_SCALE = np.array([1.32, 1.22, 1.23])
PIVOT = np.array([0, 1.5, 0])
HEAD_JOINTS = ("Head", "Eyes", "Brows", "Smile", "Tail")


def smooth(x, lo, hi):
    u = np.clip((x - lo) / (hi - lo), 0, 1)
    return u * u * (3 - 2 * u)


def blend(a, b, t):
    return {a: 1 - t, b: t}


def linear(rgb):
    if isinstance(rgb, str):
        rgb = list(bytes.fromhex(rgb.lstrip("#")))
    x = np.asarray(rgb) / 255
    return np.where(x < 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)


def unit(v):
    return v / np.maximum(1e-12, np.linalg.norm(v, axis=-1, keepdims=True))


class Model:
    def __init__(self):
        self.joints = {}
        self.parts = defaultdict(list)
        self.clips = {}
        self.materials = {}
        self.textures = {}

    def bone(self, name, parent, xyz):
        if name in HEAD_JOINTS:
            xyz = PIVOT + (xyz - PIVOT) * HEAD_SCALE
        self.joints[name] = (parent, np.array(xyz, float))

    def surface(
        self, part, xyz, weights, color="ffffff", *, wrap=False, flip=False, uv=None
    ):
        """Row-major quad patch. Smooth across UV seams but retain split UVs."""
        xyz = np.asarray(xyz, float)
        m, n = xyz.shape[:2]
        k = np.arange(m * n).reshape(m, n)[:-1, :-1].ravel()
        faces = np.vstack(
            (np.stack((k, k + 1, k + n + 1), 1), np.stack((k, k + n + 1, k + n), 1))
        )
        if flip:
            faces = faces[:, ::-1]
        if uv is None:
            uv = np.stack(np.meshgrid(np.linspace(0, 1, n), np.linspace(1, 0, m)), -1)
        tint = color(xyz) if callable(color) else color
        self.indexed(
            part,
            xyz.reshape(-1, 3),
            faces,
            weights,
            tint,
            uv.reshape(-1, 2),
            n if wrap else 0,
        )

    def indexed(self, part, p, faces, weights, color, uv, seam=0):
        a, b, c = p[faces].transpose(1, 0, 2)
        normals = np.zeros_like(p)
        cross = np.cross(b - a, c - a)
        for inds in faces.T:
            np.add.at(normals, inds, cross)
        if seam:
            normals[::seam] += normals[seam - 1 :: seam]
            normals[seam - 1 :: seam] = normals[::seam]
        colors = np.broadcast_to(linear(color).reshape(-1, 3), p.shape)
        influences = np.zeros((len(p), 4), dtype=np.uint8)
        factors = np.zeros((len(p), 4), dtype=np.uint8)
        lookup = list(self.joints)
        if isinstance(weights, str):
            influences[:, 0] = lookup.index(weights)
            factors[:, 0] = 255
        else:
            for i, vertex in enumerate(p):
                joints = weights(*vertex) if callable(weights) else weights
                ordered = sorted(joints.items(), key=lambda pair: -pair[1])
                assert len(ordered) <= 4 and abs(sum(joints.values()) - 1) < 1e-5
                for j, (name, weight) in enumerate(ordered):
                    influences[i, j] = lookup.index(name)
                    factors[i, j] = round(weight * 255)
                factors[i, 0] = int(factors[i, 0]) + 255 - int(factors[i].sum())
        # Quantization can round a small blend to zero. Clear the corresponding
        # joint index too, as required by glTF for unused weight slots.
        influences[factors == 0] = 0
        # Bake the portrait proportions into the shared bind space, including
        # every haircut, the animated ponytail and interchangeable accessories.
        head = np.isin(influences, [lookup.index(j) for j in HEAD_JOINTS])
        scale = 1 + (factors * head).sum(1)[:, None] / 255 * (HEAD_SCALE - 1)
        p = PIVOT + (p - PIVOT) * scale
        normals /= scale
        self.parts[part].append(
            (p, unit(normals), uv.reshape(-1, 2), colors, influences, factors, faces)
        )

    def loft(self, part, rows, weights, color="ffffff", n=24, shape=None):
        """Horizontal cross sections from hem to crown: y, x, z, half width, depth."""
        y, x, z, w, d = (a[:, None] for a in np.array(rows, float).T)
        a = np.linspace(-np.pi, np.pi, n + 1)
        xyz = np.stack(np.broadcast_arrays(x + w * np.sin(a), y, z + d * np.cos(a)), -1)
        if shape:
            xyz = shape(xyz, a, y)
        self.surface(part, xyz, weights, color, wrap=True)

    def sweep(
        self,
        part,
        points,
        widths,
        weights,
        color="ffffff",
        depth=1.0,
        axis=(0, 0, 1),
        n=8,
        steps=None,
    ):
        """Tapered elliptical sweep. The axis sets the direction of the shallow side."""
        knots = np.linspace(0, 1, len(points))
        path = CubicSpline(knots, points, bc_type="natural")
        t = np.linspace(0, 1, steps or len(points) * 2)
        tangent = unit(path(t, 1))
        wide = unit(np.cross(tangent, axis))
        thin = np.cross(wide, tangent)
        angle = np.linspace(-np.pi, np.pi, n + 1)[:, None]
        r = np.interp(t, knots, np.broadcast_to(widths, len(points)))[:, None, None]
        xyz = path(t)[:, None] + r * (
            wide[:, None] * np.sin(angle) + thin[:, None] * depth * np.cos(angle)
        )
        if part.startswith("Hair_"):
            # Shade the roots, overlapping edges and fine ridges of each lock.
            ridges = 0.97 + 0.03 * np.cos(4 * angle.T + 0.5 * t[:, None])
            sheen = 0.88 + 0.12 * np.sin(np.pi * t)
            color = (
                np.array(list(bytes.fromhex(color)))
                * (sheen[:, None] * ridges)[..., None]
            )
        self.surface(part, xyz, weights, color, wrap=True)

    def save(self, filename):
        binary = bytearray()
        doc = {
            "asset": {
                "version": "2.0",
                "generator": "KampusKonek / SNSU student atelier",
            },
            "scenes": [{"nodes": []}],
            "scene": 0,
            "nodes": [],
            "meshes": [],
            "materials": [],
            "skins": [],
            "accessors": [],
            "bufferViews": [],
        }
        nodes = doc["nodes"]
        roots = doc["scenes"][0]["nodes"]

        def view(data, target=None):
            binary.extend(bytes(-len(binary) % 4))
            ref = {"buffer": 0, "byteOffset": len(binary), "byteLength": len(data)}
            if target:
                ref["target"] = target
            doc["bufferViews"].append(ref)
            binary.extend(data)
            return len(doc["bufferViews"]) - 1

        def accessor(data, dtype="f", *, normalized=False, bounds=False, target=None):
            data = np.ascontiguousarray(data, dtype=dtype)
            size = 1 if data.ndim == 1 else data.shape[1]
            a = {
                "bufferView": view(data.tobytes(), target),
                "count": len(data),
                "componentType": {"f": 5126, "B": 5121, "H": 5123}[dtype],
                "type": {1: "SCALAR", 2: "VEC2", 3: "VEC3", 4: "VEC4", 16: "MAT4"}[
                    size
                ],
            }
            if bounds:
                a.update(
                    min=np.atleast_1d(data.min(0)).tolist(),
                    max=np.atleast_1d(data.max(0)).tolist(),
                )
            if normalized:
                a["normalized"] = True
            doc["accessors"].append(a)
            return len(doc["accessors"]) - 1

        for key, data in self.textures.items():
            doc.setdefault("images", []).append(
                {"name": key, "mimeType": "image/png", "bufferView": view(data)}
            )
            doc.setdefault("textures", []).append({"source": len(doc["images"]) - 1})
        for name, (base, rough, tex) in self.materials.items():
            pbr = {
                "baseColorFactor": [*linear(base), 1],
                "roughnessFactor": rough,
                "metallicFactor": 0,
            }
            mat = {"name": name, "pbrMetallicRoughness": pbr, "doubleSided": True}
            if tex:
                pbr["baseColorTexture"] = {"index": list(self.textures).index(tex)}
                if tex != "Strands":
                    mat.update(alphaMode="MASK", alphaCutoff=0.42)
            doc["materials"].append(mat)

        inverse = []
        for name, (parent, xyz) in self.joints.items():
            if parent:
                nodes[list(self.joints).index(parent)].setdefault(
                    "children", []
                ).append(len(nodes))
            else:
                roots.append(len(nodes))
            local = xyz - self.joints[parent][1] if parent else xyz
            nodes.append({"name": name, "translation": local.tolist()})
            matrix = np.eye(4)
            matrix[:3, 3] = -xyz
            inverse.append(matrix.T.flatten())
        doc["skins"].append(
            {
                "name": "Student",
                "joints": list(range(len(nodes))),
                "skeleton": 0,
                "inverseBindMatrices": accessor(inverse),
            }
        )

        triangles = 0
        for name, parts in self.parts.items():
            material = name.split("_")[0]
            offsets = np.cumsum([0] + [len(p[0]) for p in parts[:-1]])
            idx = np.vstack([p[-1] + offset for p, offset in zip(parts, offsets)])
            pos, norm, uv, color, joint, weight = [
                np.vstack(a) for a in list(zip(*parts))[:-1]
            ]
            assert len(pos) < 65535 and np.isfinite(pos).all()
            valid = np.linalg.norm(norm, axis=1) > 0.99
            norm[~valid] = [0, 1, 0]
            rgba = np.column_stack((color, np.ones(len(pos))))
            attrs = {
                "POSITION": accessor(pos, bounds=True, target=34962),
                "NORMAL": accessor(norm, target=34962),
                "TEXCOORD_0": accessor(
                    np.rint(uv * 65535), "H", normalized=True, target=34962
                ),
                "COLOR_0": accessor(
                    np.rint(rgba.clip(0, 1) * 255), "B", normalized=True, target=34962
                ),
                "JOINTS_0": accessor(joint, "B", target=34962),
                "WEIGHTS_0": accessor(weight, "B", normalized=True, target=34962),
            }
            triangles += len(idx)
            prim = {
                "attributes": attrs,
                "indices": accessor(idx.flatten(), "H", target=34963),
                "material": list(self.materials).index(material),
            }
            roots.append(len(nodes))
            nodes.append({"name": name, "mesh": len(doc["meshes"]), "skin": 0})
            doc["meshes"].append({"name": name + "Mesh", "primitives": [prim]})

        for name, (times, tracks) in self.clips.items():
            anim = {"name": name, "samplers": [], "channels": []}
            src = accessor(times, bounds=True)
            for (joint, transform), values in tracks.items():
                if transform == "rotation":
                    values = Rotation.from_euler("XYZ", values).as_quat()
                dest = accessor(values)
                target = {"node": list(self.joints).index(joint), "path": transform}
                anim["channels"].append(
                    {"sampler": len(anim["samplers"]), "target": target}
                )
                anim["samplers"].append({"input": src, "output": dest})
            doc.setdefault("animations", []).append(anim)
        binary.extend(bytes(-len(binary) % 4))
        doc["buffers"] = [{"byteLength": len(binary)}]
        meta = json.dumps(doc, separators=(",", ":"), allow_nan=False).encode()
        meta += b" " * (-len(meta) % 4)
        output = PUBLIC / "students" / filename
        output.parent.mkdir(exist_ok=True)
        output.write_bytes(
            struct.pack(
                "<4s4I", b"glTF", 2, 28 + len(meta) + len(binary), len(meta), 0x4E4F534A
            )
            + meta
            + struct.pack("<I4s", len(binary), b"BIN\0")
            + binary
        )
        print(
            filename,
            triangles,
            "triangles,",
            len(self.parts),
            "draws,",
            output.stat().st_size,
            "bytes",
        )
