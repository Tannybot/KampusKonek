import { memo, useId, useMemo, useRef, useState } from "react";
import { Minus, Plus, Scan } from "@/components/Icons";
import { at, details, ids, isGuide, planNumber, useGame, walkTo } from "@/lib/game";
import { portraitSource } from "@/lib/guides";
import layout from "@world/layout.json";
import { isEastWing } from "@world/site";
import { site } from "@/scene/site";
import { trees, palms } from "@/scene/obstacles";
const names: Record<string, string> = {
  "student-west": "Student Center",
  "student-east": "Student Center",
  registrar: "Registrar",
  library: "College Library",
  clinic: "Clinic",
  garage: "Garage",
  auto: "Automotive",
  electrical: "Electrical Eng.",
  office: "Management",
  canteen: "Canteen",
  sac: "SAC",
  hm: "HM",
  "lab-1": "Lab 1",
  "lab-2": "Lab 2",
  "lab-3": "Lab 3",
};
const colors: Record<string, string> = {
  lab: "#f2d097",
  student: "#f3be83",
  office: "#f5c194",
  library: "#e9b777",
  clinic: "#ffb2a1",
  utility: "#d7dace",
  space: "#d2d8c9",
  cross: "#429173",
  blue: "#92cedf",
};
const Plan = memo(function Plan({ mini }: { mini: boolean }) {
  const clip = useId();
  const edge = layout.outline.map((p) => p.join(",")).join(" ");
  const road = `M${site.streetX(-84) + 4.5} -84 L${site.streetX(82) + 4.5} 82`;
  const boundary = site.walls.map(({ a, b }) => `M${a.join(" ")}L${b.join(" ")}`).join("");
  return (
    <g pointerEvents="none">
      <rect x="-160" y="-160" width="320" height="320" fill="#cde4cb" />
      <path d={road} stroke="#faf8ed" strokeWidth="9" />
      <path d={road} stroke="#b4c5bb" strokeWidth="7.8" />
      <path d="M-65 80H65" stroke="#b4c5bb" strokeWidth="7" />
      {!mini && (
        <text
          transform={`translate(${site.streetX(0) + 4.5},0) rotate(84)`}
          fontSize="2.7"
          fill="#364e47"
          fontWeight="700"
          letterSpacing=".95"
          textAnchor="middle"
        >
          MAGALLANES
        </text>
      )}
      <defs>
        <clipPath id={clip}>
          <polygon points={edge} />
        </clipPath>
      </defs>
      <polygon points={edge} fill="#a5d190" />
      <g clipPath={"url(#" + clip + ")"}>
        {layout.paths.map(([x, z, w, d], i) => (
          <rect key={i} x={x - w / 2} y={z - d / 2} width={w} height={d} fill="#fff9e8" />
        ))}
        {layout.parking.map(([x, z, w, d], i) => (
          <g key={i} transform={`translate(${x - w / 2} ${z - d / 2})`}>
            <rect width={w} height={d} fill="#c3d0cc" rx=".4" />
            {Array.from({ length: i ? 6 : 11 }, (_, j) => (
              <line
                key={j}
                x1={i ? 0 : ((j + 1) * w) / 12}
                x2={i ? w : ((j + 1) * w) / 12}
                y1={i ? ((j + 1) * d) / 7 : 0}
                y2={i ? ((j + 1) * d) / 7 : d}
                stroke="white"
                strokeWidth=".28"
              />
            ))}
            {!i && (
              <>
                <path d={`M0 ${d / 2} h${w}`} stroke="white" strokeWidth=".36" />
                <rect
                  x={w / 2 - 2.5}
                  y={d / 2 - 2.5}
                  width="5"
                  height="5"
                  rx="1.4"
                  fill="#465a53"
                />
                <text
                  x={w / 2}
                  y={d / 2 + 1.1}
                  fontSize="3"
                  fontWeight="700"
                  fill="white"
                  textAnchor="middle"
                >
                  P
                </text>
              </>
            )}
          </g>
        ))}
        {layout.buildings.map(({ id, rect: [x, z, w, d], kind }) => {
          const a = d > w * 1.2 ? -90 : 0;
          const label = names[id];
          return (
            <g key={id} transform={`translate(${x} ${z})`}>
              <rect x={-w / 2} y={-d / 2 + 0.34} width={w} height={d} rx=".4" fill="#8da493" />
              <rect
                x={-w / 2}
                y={-d / 2}
                width={w}
                height={d}
                rx=".4"
                fill={isEastWing(id) ? "#67a8ac" : (colors[kind] ?? "#f5d9b0")}
                stroke="#fffaed"
                strokeWidth=".33"
              />
              {w > 0.78 && d > 0.78 && (
                <rect
                  x={-w / 2 + 0.39}
                  y={-d / 2 + 0.39}
                  width={w - 0.78}
                  height={d - 0.78}
                  rx=".28"
                  fill="none"
                  stroke="#5c553620"
                  strokeWidth=".19"
                />
              )}
              {!mini && label && (
                <text
                  transform={"rotate(" + a + ")"}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={Math.min(2.45, (a ? d : w) / (label.length * 0.65))}
                  fill="#1a3129"
                  fontWeight="700"
                >
                  {label}
                </text>
              )}
            </g>
          );
        })}
        {trees.concat(palms).map(([px, pz], i) => (
          <g key={i}>
            <circle cx={px} cy={pz + 0.28} r="1.08" fill="#39875e" />
            <circle cx={px - 0.1} cy={pz - 0.14} r="1.01" fill={i % 3 ? "#6bb452" : "#8dc852"} />
          </g>
        ))}
      </g>
      <g strokeLinecap="round">
        <path d={boundary} stroke="#215644" strokeWidth={mini ? 0.84 : 0.94} />
        <path d={boundary} stroke="#f1edcf" strokeWidth=".36" />
        {site.walls.map(({ a, b }, i) =>
          [a, b].map(([x, z], j) => (
            <circle key={i * 2 + j} cx={x} cy={z} r=".63" fill="#1d5e4d" />
          )),
        )}
      </g>
    </g>
  );
});
// Spread overlapping plan badges without changing where a route ends.
// Prefer moving a guide portrait away from a numbered building entrance.
function planPins(radius: number) {
  const pins = Object.fromEntries(ids.map((id) => [id, [...at(id)]]));
  if (!radius) return pins;
  for (let i = 0; i < ids.length; i++) {
    const id = ids[i],
      a = pins[id];
    for (let j = i + 1; j < ids.length; j++) {
      const other = ids[j],
        b = pins[other];
      const dx = a[0] - b[0],
        dy = a[1] - b[1],
        distance = Math.hypot(dx, dy);
      if (!distance || distance >= radius * 2.18) continue;
      const shift = (radius * 2.18 - distance) / distance;
      const share = isGuide(id) ? 1 : isGuide(other) ? 0 : 0.5;
      a[0] += dx * shift * share;
      a[1] += dy * shift * share;
      b[0] -= dx * shift * (1 - share);
      b[1] -= dy * shift * (1 - share);
    }
  }
  return pins;
}

export default function CampusMap({ mini = false }: { mini?: boolean }) {
  const portraitClip = useId();
  const {
    position: [x, z],
    yaw,
    visited,
    content,
    destination,
    path,
    flat,
    panel,
  } = useGame();
  const [zoom, setZoom] = useState(1),
    [center, setCenter] = useState([3, 0]);
  const width = 120 / zoom,
    height = 164 / zoom;
  const view = mini
    ? [x - 26, z - 26, 52, 52]
    : [center[0] - width / 2, center[1] - height / 2, width, height];
  const r = mini ? 1.49 : Math.min(2.8, 4 / zoom);
  const pins = useMemo(() => planPins(mini ? 0 : r), [mini, r]);
  const routePoints = useMemo(() => path.map((p) => p.join(",")).join(" "), [path]);
  const anchor = useRef<number[] | null>(null);
  const dragged = useRef(false);
  const clamp = (p: number[], k: number) => [
    Math.max(-57 + 60 / k, Math.min(63 - 60 / k, p[0])),
    Math.max(-82 + 82 / k, Math.min(82 - 82 / k, p[1])),
  ];
  function scale(next: number) {
    const k = Math.max(1, Math.min(4, next));
    setZoom(k);
    setCenter(clamp(zoom === 1 ? [x, z] : center, k));
  }
  const svg = (
    <svg
      viewBox={view.join(" ")}
      className="mapart"
      role={mini ? "img" : "group"}
      aria-label="SNSU Main Campus plan"
      onPointerDown={(e) => {
        if (mini || e.button !== 0 || !e.isPrimary || (e.target as Element).closest(".map-pin"))
          return;
        dragged.current = false;
        anchor.current = [e.clientX, e.clientY, ...center];
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const a = anchor.current;
        if (!a || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
        if (!dragged.current && Math.hypot(a[0] - e.clientX, a[1] - e.clientY) < 5) return;
        dragged.current = true;
        if (zoom === 1) return;
        const ratio = e.currentTarget.getScreenCTM()?.a ?? 1;
        setCenter(
          clamp([a[2] + (a[0] - e.clientX) / ratio, a[3] + (a[1] - e.clientY) / ratio], zoom),
        );
      }}
      onPointerUp={(e) => {
        if (
          mini ||
          !anchor.current ||
          dragged.current ||
          !e.currentTarget.hasPointerCapture(e.pointerId)
        )
          return;
        const matrix = e.currentTarget.getScreenCTM();
        if (!matrix) return;
        const point = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse());
        // Expand each pin to a 44px touch area in screen space, even at fit zoom.
        // Where two areas overlap, prefer the nearest marker to the tap.
        const nearby = content.places
          .map(({ id }) => {
            const [px, py] = pins[id];
            return { id, distance: Math.hypot(px - point.x, py - point.y) * matrix.a };
          })
          .filter((p) => p.distance <= 22)
          .sort((a, b) => a.distance - b.distance);
        if (nearby.length) details(nearby[0].id);
        else if (flat && !panel) walkTo([point.x, point.y]);
      }}
      onLostPointerCapture={() => (anchor.current = null)}
    >
      <Plan mini={mini} />
      {!mini && (
        <defs>
          <clipPath id={portraitClip}>
            <circle r="1" />
          </clipPath>
        </defs>
      )}
      {path.length > 1 &&
        ["#fff8da", "var(--route)"].map((color, i) => (
          <polyline
            key={color}
            points={routePoints}
            stroke={color}
            strokeWidth={i ? 1.03 : 1.72}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
            pointerEvents="none"
          />
        ))}
      {path.length > 1 && !destination && (
        <circle
          pointerEvents="none"
          cx={path.at(-1)![0]}
          cy={path.at(-1)![1]}
          r={1.45}
          stroke="white"
          strokeWidth={0.42}
          fill="var(--route)"
        />
      )}
      {content.places.map(({ id, name }) => {
        const p = pins[id],
          guide = isGuide(id);
        if (mini && (Math.abs(x - p[0]) > 28 || Math.abs(z - p[1]) > 28)) return null;
        return (
          <g
            key={id}
            transform={"translate(" + p.join(" ") + ")"}
            className="map-pin"
            {...(!mini
              ? {
                  role: "button",
                  tabIndex: 0,
                  "aria-label": name,
                  onClick: () => details(id),
                  onKeyDown: (e: React.KeyboardEvent) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      details(id);
                    }
                  },
                }
              : {})}
          >
            <title>{name}</title>
            <circle r={r * 1.06} fill="transparent" />
            <circle
              r={r}
              fill={
                destination === id || guide
                  ? "var(--walk)"
                  : visited.includes(id)
                    ? "var(--success)"
                    : "var(--forest)"
              }
              stroke="white"
              strokeWidth=".29"
            />
            {guide && !mini ? (
              <g transform={`scale(${r * 0.9})`} clipPath={`url(#${portraitClip})`}>
                <circle r="1" fill="var(--surface)" />
                <image
                  href={portraitSource(id)}
                  x="-1"
                  y="-1"
                  width="2"
                  height="2"
                  preserveAspectRatio="xMidYMin slice"
                />
              </g>
            ) : (
              <text
                y={r * 0.06}
                fontSize={r * (guide ? 1.38 : 1.08)}
                fontWeight="700"
                textAnchor="middle"
                dominantBaseline="central"
                fill="white"
              >
                {guide ? "!" : planNumber(id)}
              </text>
            )}
          </g>
        );
      })}
      <g transform={`translate(${x} ${z}) rotate(${(yaw * 180) / Math.PI})`} pointerEvents="none">
        <path d="M0 0L-4 -7Q0 -9 4 -7Z" fill="#2988fe" opacity=".22" />
        <circle r="2.8" fill="#2196ff" opacity=".27" />
        <path
          d="M0 -2.7L2 1.95 L0 1.1L-2 1.95Z"
          stroke="white"
          strokeLinejoin="round"
          strokeWidth=".46"
          fill="var(--player)"
        />
      </g>
    </svg>
  );
  if (mini) return svg;
  return (
    <div className="plan-frame" data-movable={zoom > 1}>
      {svg}
      <div className="zoom-tools">
        <button aria-label="Zoom in" disabled={zoom >= 4} onClick={() => scale(zoom * 1.6)}>
          <Plus />
        </button>
        <button aria-label="Zoom out" disabled={zoom <= 1} onClick={() => scale(zoom / 1.6)}>
          <Minus />
        </button>
        <button aria-label="Fit campus" onClick={() => scale(1)}>
          <Scan size={16} />
        </button>
      </div>
    </div>
  );
}
