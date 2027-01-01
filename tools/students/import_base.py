"""Extract the CC0 MakeHuman hm08 sections visible in the SNSU uniform."""

import hashlib
import sys
from pathlib import Path

import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

SHA256 = "8e761e6624b8f54536409135d1636da63b32486a90d4897f84e121d144f6fb4c"


def section(vertices, faces):
    # Keep only the outer shell, discarding disconnected mouth interiors.
    edges = np.concatenate([faces[:, [i, (i + 1) % 4]] for i in range(4)])
    graph = coo_matrix((np.ones(len(edges)), edges.T), shape=(len(vertices),) * 2)
    _, labels = connected_components(graph, directed=False)
    main = np.bincount(labels).argmax()
    faces = faces[labels[faces[:, 0]] == main]
    ids, faces = np.unique(faces, return_inverse=True)
    return vertices[ids], faces.reshape(-1, 4).astype(np.uint16)


def extract(path):
    data = path.read_bytes()
    if hashlib.sha256(data).hexdigest() != SHA256:
        raise ValueError("Expected the hm08 revision listed in README.md")
    points, body = [], []
    for line in data.decode().splitlines():
        if line.startswith("v "):
            points.append(line.split()[1:])
        if line.startswith("f "):
            body.append([int(i.split("/")[0]) - 1 for i in line.split()[1:]])
        if line.startswith("g helper-"):
            break
    v, f = np.array(points, float), np.array(body)
    x, y, z = v[f].mean(1).T
    # Open the front for new facial topology, leaving the jaw, ears and neck.
    head, skull = section(v, f[(y > 5.72) & (z < 0.96)])
    arm, sleeve = section(v, f[(x > 2.2) & (y > 1) & (y < 4.55)])
    np.savez_compressed(
        Path(__file__).with_name("hm08.npz"),
        head=head,
        skull=skull,
        arm=arm,
        sleeve=sleeve,
    )


if __name__ == "__main__":
    extract(Path(sys.argv[1]))
