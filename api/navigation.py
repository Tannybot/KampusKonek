import json
from itertools import product
from math import dist
from pathlib import Path

import networkx as nx

DATA = Path(__file__).resolve().parents[1] / "packages" / "world"
LAYOUT = json.loads((DATA / "layout.json").read_text(encoding="utf8"))
NODES = [tuple(p) for p in LAYOUT["nodes"]]
RECTS = [b["rect"] for b in LAYOUT["buildings"]]
for group in LAYOUT["props"].values():
    RECTS.extend([*p, *group["size"]] for p in group["points"])
GRAPH = nx.Graph()
for a, b in LAYOUT["edges"]:
    GRAPH.add_edge(NODES[a], NODES[b], weight=dist(NODES[a], NODES[b]))


def visible(p, q):
    dx, dz = q[0] - p[0], q[1] - p[1]
    for rect in RECTS:
        # Allow a player grazing a corner to move away, never through the wall.
        gap = max(abs(p[0] - rect[0]) - rect[2] / 2, abs(p[1] - rect[1]) - rect[3] / 2)
        margin = min(0.26, max(0.0, gap - 1e-6))
        lo, hi = 0.0, 1.0
        for axis, delta in enumerate((dx, dz)):
            offset = rect[axis] - p[axis]
            padding = rect[axis + 2] / 2 + margin
            if delta == 0:
                if abs(offset) > padding:
                    break
                continue
            t = (offset - padding) / delta
            u = (offset + padding) / delta
            lo, hi = max(lo, min(t, u)), min(hi, max(t, u))
            if lo > hi:
                break
        else:
            return False
    return True


def project(origin, a, b):
    dx, dz = b[0] - a[0], b[1] - a[1]
    u = ((origin[0] - a[0]) * dx + (origin[1] - a[1]) * dz) / (dx**2 + dz**2)
    t = min(1, max(0, u))
    return (a[0] + t * dx, a[1] + t * dz)


def on_site(p, radius=0.29):
    ring = LAYOUT["outline"]
    for (x, y), q in zip(ring, ring[1:] + ring[:1]):
        dx, dy = q[0] - x, q[1] - y
        if dx * (p[1] - y) - dy * (p[0] - x) < radius * dist((x, y), q) - 1e-6:
            return False
    return True


def find_route(origin, destination):
    x, z = origin
    left, top, right, bottom = LAYOUT["bounds"]
    if not on_site(origin, 0.25) or not left <= x <= right or not top <= z <= bottom:
        raise ValueError("Origin outside the orientation map")
    if any(abs(x - cx) < w / 2 and abs(z - cz) < d / 2 for cx, cz, w, d in RECTS):
        raise ValueError("Origin inside an obstacle")
    end = NODES[LAYOUT["targets"][destination]]
    options = []
    endpoints = set()
    for i, j in LAYOUT["edges"]:
        a, b = NODES[i], NODES[j]
        p = project(origin, a, b)
        options.append((dist(origin, p), a, b, p))
        for node in (a, b):
            if node not in endpoints:
                endpoints.add(node)
                options.append((dist(origin, node), a, b, node))
    options.sort(key=lambda entry: entry[0])

    def attachment(pos):
        return next((entry for entry in options if visible(pos, entry[-1])), None)

    via = []
    match = attachment(origin)
    if not match:
        corners = [
            (cx + sx * (w / 2 + 0.34), cz + sz * (d / 2 + 0.34))
            for cx, cz, w, d in RECTS
            for sx, sz in product((-1, 1), repeat=2)
        ]
        for corner in sorted(corners, key=lambda p: dist(origin, p)):
            if not (
                left + 0.4 <= corner[0] <= right - 0.4
                and top + 0.4 <= corner[1] <= bottom - 0.4
            ):
                continue
            if (
                on_site(corner)
                and visible(origin, corner)
                and (match := attachment(corner))
            ):
                via.append(corner)
                break
    if not match:
        raise ValueError("No visible path from this point")
    _, a, b, start = match
    # Only an interior projection needs a temporary node. Never mutate the
    # graph shared by concurrent requests.
    graph = GRAPH
    if start != a and start != b:
        graph = GRAPH.copy()
        for node in (a, b):
            graph.add_edge(start, node, weight=dist(start, node))
    path = [origin, *via]
    for point in nx.astar_path(graph, start, end, heuristic=dist):
        if dist(path[-1], point) > 0.01:
            path.append(point)
    return path
