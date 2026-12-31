import { useEffect, useState } from "react";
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
function Joystick() {
  const [move, setMove] = useState([0, 0]);
  function track(e: React.PointerEvent<HTMLDivElement>) {
    const b = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - b.left - b.width / 2,
      z = e.clientY - b.top - b.height / 2;
    const d = Math.max(34, Math.hypot(x, z));
    input.stick = [x / d, z / d];
    setMove(input.stick);
  }
  return (
    <div
      className="joystick touch"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        track(e);
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) track(e);
      }}
      onLostPointerCapture={() => {
        input.stick = [0, 0];
        setMove(input.stick);
      }}
    >
      <span style={{ transform: `translate(${move[0] * 34}px,${move[1] * 34}px)` }} />
    </div>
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
      <Joystick />
      <button
        className="run touch"
        aria-label="Hold to run"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          input.run = true;
        }}
        onLostPointerCapture={() => (input.run = false)}
      >
        <Footprints />
      </button>
    </div>
  );
}
