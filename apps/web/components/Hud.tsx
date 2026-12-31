import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  PlaceIcon,
  Wave,
  ChevronRight,
  Expand,
  ArrowUp,
  Flag,
  Footprints,
  Map,
  Maximize,
  Minimize,
  Mouse,
  Navigation,
  Pause,
  Play,
  Search,
  Settings2,
  Sparkles,
  BookMarked,
  X,
} from "@/components/Icons";
import {
  active,
  enterGate,
  change,
  closest,
  details,
  input,
  isGuide,
  navigate,
  open,
  switchView,
  stop,
  travelTime,
  useGame,
} from "@/lib/game";
import { lengthOf } from "@world/navigation";
import { stampKey } from "@/lib/passport";
import CampusMap from "./Map";
import ExplorerTools, { Modes } from "./ExplorerTools";
import { Menu, Users } from "@/components/Icons";

function Compass({ yaw }: { yaw: number }) {
  const degree = ((((yaw * 180) / Math.PI) % 360) + 360) % 360;
  return (
    <div className="compass" aria-label={"Heading " + Math.round(degree) + " degrees"}>
      {Array.from({ length: 25 }, (_, i) => {
        const n = Math.floor(degree / 7.5) + i - 12,
          v = (n + 48) % 48;
        return (
          <span
            className={v % 6 ? "tick" : "bearing"}
            key={n}
            style={{ left: `calc(50% + ${(n * 7.5 - degree) * 2.1}px)` }}
          >
            {["0°", "45°", "90°", "135°", "180°", "225°", "270°", "315°"][v / 6]}
          </span>
        );
      })}
      <i />
    </div>
  );
}
function TouchControls() {
  const zone = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const run = useRef<number | null>(null);
  const [origin, setOrigin] = useState<React.CSSProperties>();
  const [move, setMove] = useState([0, 0]);
  const panelOpen = useGame((g) => !!g.panel);

  function releaseStick(e?: React.PointerEvent) {
    if (!drag.current || (e && drag.current.id !== e.pointerId)) return;
    drag.current = null;
    input.stick = [0, 0];
    setMove(input.stick);
    setOrigin(undefined);
  }
  function releaseRun(e?: React.PointerEvent) {
    if (e && run.current !== e.pointerId) return;
    run.current = null;
    input.run = false;
  }
  useEffect(() => {
    // Start a floating stick only on open ground. Let markers, map pins and
    // other controls receive touches even when they're inside the zone.
    function float(e: PointerEvent) {
      const pad = zone.current;
      if (!pad || drag.current || e.pointerType !== "touch" || panelOpen) return;
      if (!(e.target instanceof Element) || !e.target.matches(".world canvas, .flat-view")) return;
      const { clientX: x, clientY: y } = e;
      const bounds = pad.getBoundingClientRect();
      if (x < bounds.left || x > bounds.right || y < bounds.top || y > bounds.bottom) return;
      e.stopPropagation();
      pad.setPointerCapture(e.pointerId);
      drag.current = { id: e.pointerId, x, y };
      const center = (n: number) => `clamp(var(--radius), ${n}px, 100% - var(--radius))`;
      setOrigin({ left: center(x - bounds.left), top: center(y - bounds.top) });
    }
    function reset() {
      releaseStick();
      releaseRun();
    }
    if (panelOpen) reset();
    window.addEventListener("pointerdown", float, true);
    window.addEventListener("resize", reset);
    window.addEventListener("blur", reset);
    document.addEventListener("visibilitychange", reset);
    return () => {
      window.removeEventListener("pointerdown", float, true);
      window.removeEventListener("resize", reset);
      window.removeEventListener("blur", reset);
      document.removeEventListener("visibilitychange", reset);
    };
  }, [panelOpen]);

  function track(e: React.PointerEvent) {
    const start = drag.current;
    if (!start || start.id !== e.pointerId) return;
    const x = e.clientX - start.x,
      y = e.clientY - start.y;
    const d = Math.max(34, Math.hypot(x, y));
    input.stick = [x / d, y / d];
    setMove(input.stick);
  }
  return (
    <>
      <div
        className="stick-zone touch"
        ref={zone}
        onPointerMove={track}
        onPointerUp={releaseStick}
        onPointerCancel={releaseStick}
        onLostPointerCapture={releaseStick}
      >
        <div
          className="joystick"
          style={origin}
          onPointerDown={(e) => {
            if (drag.current || e.button !== 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            const b = e.currentTarget.getBoundingClientRect();
            drag.current = { id: e.pointerId, x: b.left + b.width / 2, y: b.top + b.height / 2 };
            track(e);
          }}
        >
          <span style={{ transform: `translate(${move[0] * 50}%,${move[1] * 50}%)` }} />
        </div>
      </div>
      <button
        className="run touch"
        aria-label="Hold to run"
        onPointerDown={(e) => {
          if (run.current !== null || e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          run.current = e.pointerId;
          input.run = true;
        }}
        onPointerUp={releaseRun}
        onPointerCancel={releaseRun}
        onLostPointerCapture={releaseRun}
      >
        <Footprints />
      </button>
    </>
  );
}
export default function Hud() {
  const game = useGame(),
    { content, position, yaw, visited, toast, destination, path, walking, flat, unavailable } =
      game;
  const { mission, next, remaining } = active(game),
    near = closest(position);
  const name = (id: string) => content.places.find((p) => p.id === id)?.name;
  const [max, setMax] = useState(false),
    [full, setFull] = useState(false);
  useEffect(() => {
    setFull(document.fullscreenEnabled);
    const check = () => setMax(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", check);
    return () => document.removeEventListener("fullscreenchange", check);
  }, []);
  if (!flat && game.view !== "walk") return <ExplorerTools />;
  const action = next
    ? isGuide(next.id)
      ? "Meet " + next.name + ", your guide"
      : next.name
    : game.stamps[stampKey(mission)]
      ? "Stamp collected!"
      : "Take stamp challenge";
  return (
    <div className={flat ? "hud" : "hud walking-ui"}>
      <TouchControls />
      {!flat && <Modes />}
      <div className="identity glass">
        <img src="/snsu-seal.png" width="48" height="48" alt="SNSU seal" />
        <div>
          <h1>
            Kampus<span>Konek</span>
          </h1>
          <p>
            SNSU Main Campus <b>Plan</b>
          </p>
        </div>
      </div>
      <button className="task" title="Open passport" onClick={() => open("missions")}>
        <span className="quest-title">
          <Flag size={15} fill="currentColor" />
          {mission.name}
          <ChevronRight size={15} />
        </span>
        <strong>{action}</strong>
        <span className="meter">
          {mission.steps.map((s) => (
            <i className={visited.includes(s) ? "filled" : ""} key={s} />
          ))}
          <b>
            {mission.steps.length - remaining.length}/{mission.steps.length}
          </b>
        </span>
      </button>
      {!flat && <Compass yaw={yaw} />}
      <div className="tools">
        <button className="search glass" aria-label="Search campus" onClick={() => open("search")}>
          <Search />
          <span>Search campus</span>
          <kbd>/</kbd>
        </button>
        {!flat && (
          <button className="circle glass walk-menu" aria-label="Menu" onClick={() => open("menu")}>
            <Menu />
          </button>
        )}
        {full && (
          <button
            className="circle glass screen"
            aria-label={max ? "Exit fullscreen" : "Fullscreen"}
            onClick={() =>
              max ? document.exitFullscreen() : document.documentElement.requestFullscreen()
            }
          >
            {max ? <Minimize /> : <Maximize />}
          </button>
        )}
        <button className="circle glass" aria-label="Settings" onClick={() => open("settings")}>
          <Settings2 />
        </button>
      </div>
      {!flat && (
        <button className="minimap" aria-label="Expand map" onClick={() => open("map")}>
          <CampusMap mini />
          <b>
            <ArrowUp size={13} strokeWidth={3} />
          </b>
          <i>
            <Expand size={17} />
          </i>
        </button>
      )}
      {flat && (
        <button
          className="mode-banner glass"
          onClick={() => {
            if (unavailable) open("help");
            else switchView("map");
          }}
        >
          {unavailable ? "2D mode · Help" : "Return to 3D"}
        </button>
      )}
      <div className="dock glass">
        {flat ? (
          <button onClick={() => open("map")}>
            <Map /> Map
          </button>
        ) : (
          <button onClick={() => open("guides")}>
            <Users />
            Guides
          </button>
        )}
        <button onClick={() => open("missions")}>
          <BookMarked />
          Passport
        </button>
        <button onClick={() => open("directory")}>
          <BookOpen />
          Directory
        </button>
      </div>
      <button className="keybar" onClick={() => open("help")} aria-label="Controls">
        <span>
          <Mouse /> Click to walk
        </span>
        <span>
          <kbd>Shift</kbd> Run
        </span>
        {!flat && (
          <span>
            <Mouse /> Look
          </span>
        )}
        <span>
          <kbd>E</kbd> Interact
        </span>
      </button>
      {walking && !destination && (
        <aside className="route glass">
          <Footprints />
          <div>Walking</div>
          <button aria-label="Stop walking" onClick={stop}>
            <X />
          </button>
        </aside>
      )}
      {destination && (
        <aside className="route glass">
          <Navigation />
          <div>
            {name(destination)}
            <small>{travelTime(lengthOf(path))} · Auto walk</small>
          </div>
          <button
            aria-label={walking ? "Pause walk" : "Auto walk"}
            onClick={() => (walking ? change({ walking: false }) : navigate(destination, true))}
          >
            {walking ? <Pause /> : <Play />}
          </button>
          <button aria-label="Cancel route" onClick={stop}>
            <X />
          </button>
        </aside>
      )}
      {!flat && !walking && !destination && !near && game.arrival && (
        <button className="interact walk-in" onClick={enterGate}>
          <Footprints /> Walk through the gate
        </button>
      )}
      {near && !walking && (
        <button className="interact" onClick={() => details(near)}>
          {isGuide(near) ? <Wave size={21} /> : <PlaceIcon id={near} size={21} />}
          <kbd>E</kbd>
          {isGuide(near) ? "Talk to " : "Explore "}
          {name(near)}
        </button>
      )}
      {toast && (
        <div role="status" className="toast">
          <Sparkles />
          {toast}
        </div>
      )}
    </div>
  );
}
