import {
  BookMarked,
  CircleCheck,
  Drone,
  Footprints,
  Map as MapIcon,
  Menu,
  Search,
  Sparkles,
  Mouse,
  Plus,
  Minus,
  RotateCw,
  Scan,
  Tags,
  Axis3d,
  Navigation2,
  Navigation,
  Play,
  X,
} from "@/components/Icons";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  cameraCommand,
  change,
  open,
  switchView,
  useGame,
  navigate,
  stop,
  travelTime,
} from "@/lib/game";
import { lengthOf } from "@world/navigation";
import { Portrait } from "./Portrait";
import { guideOrder } from "@/lib/guides";
import { collection } from "@/lib/passport";
import { timing } from "@/lib/motion";

export function Toast() {
  const toast = useGame((g) => g.panel ? "" : g.toast);
  const reduced = useReducedMotion();
  const tone = useGame((g) => g.tone);
  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          role="status"
          className="toast"
          data-tone={tone}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduced ? 0 : timing.fade }}
        >
          {tone === "success" ? <CircleCheck /> : <Sparkles />}
          {toast}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Modes() {
  const view = useGame((g) => g.view);
  return (
    <nav className="modes" aria-label="Explore campus">
      {(
        [
          ["map", "Map", MapIcon],
          ["walk", "Walk", Footprints],
          ["aerial", "Aerial", Drone],
        ] as const
      ).map(([v, title, Icon]) => (
        <button key={v} aria-pressed={v === view} onClick={() => switchView(v)}>
          <Icon />
          {title}
        </button>
      ))}
    </nav>
  );
}
export default function ExplorerTools() {
  const { view, labels, destination, path, content, visited, stamps } = useGame();
  const { earned, ready } = collection(content, visited, stamps);
  const aerial = view === "aerial";
  const name = content.places.find((p) => p.id === destination)?.name;
  return (
    <div className="hud atlas-ui">
      <div className="atlas-left">
        <button
          className="atlas-brand"
          onClick={() => cameraCommand("fit")}
          aria-label="Fit SNSU Main Campus"
        >
          <img src="/snsu-seal.png" alt="SNSU seal" width="40" height="40" />
          <span>
            Kampus<b>Konek</b>
            <small>SNSU Main Campus</small>
          </span>
        </button>
        <button className="atlas-search" onClick={() => open("search")} aria-label="Search campus">
          <img src="/snsu-seal.png" alt="SNSU seal" width="32" height="32" />
          <Search />
          <span>Search campus</span>
          <kbd>/</kbd>
        </button>
      </div>
      <button className="atlas-menu" aria-label="Menu" onClick={() => open("menu")}>
        <Menu />
        <span>Menu</span>
      </button>
      <div className="atlas-actions">
        <button className="guide-invite glass" onClick={() => open("guides")}>
          <span>
            {guideOrder.slice(0, 3).map((id) => (
              <Portrait key={id} id={id} />
            ))}
          </span>
          Meet the guides
        </button>
        <button
          className="passport-launch glass"
          onClick={() => open("missions")}
          aria-label="Passport"
          title="Missions and stamps (P)"
        >
          <BookMarked /> Passport
          <span className={ready ? "pending" : ""}>
            {ready ? <CircleCheck /> : earned + "/" + content.missions.length}
          </span>
        </button>
      </div>
      <div className="camera-tools">
        <div>
          <button
            className="orient"
            onClick={() => cameraCommand("align")}
            title="Align to the top of the campus plan"
            aria-label="Align to plan"
          >
            <span id="bearing">
              <Navigation2 />
            </span>
            <small>0°</small>
          </button>
          <button onClick={() => cameraCommand("in")} aria-label="Zoom in" title="Zoom in">
            <Plus />
          </button>
          <button onClick={() => cameraCommand("out")} aria-label="Zoom out" title="Zoom out">
            <Minus />
          </button>
        </div>
        <div>
          <button onClick={() => cameraCommand("fit")} title="Fit campus" aria-label="Fit campus">
            <Scan />
          </button>
          <button
            onClick={() => cameraCommand("rotate")}
            title="Rotate map"
            aria-label="Rotate map"
          >
            <RotateCw />
          </button>
          {aerial && (
            <button
              onClick={() => cameraCommand("tilt")}
              title="Tilt camera"
              aria-label="Tilt camera"
            >
              <Axis3d />
            </button>
          )}
          <button
            onClick={() => change({ labels: !labels })}
            title="Show labels"
            aria-label="Show labels"
            aria-pressed={labels}
          >
            <Tags />
          </button>
        </div>
      </div>
      {destination && (
        <aside className="atlas-route">
          <Navigation />
          <span>
            {name}
            <small>{travelTime(lengthOf(path))} · Auto walk</small>
          </span>
          <button aria-label="Auto walk" onClick={() => navigate(destination, true)}>
            <Play />
          </button>
          <button aria-label="Cancel route" onClick={stop}>
            <X />
          </button>
        </aside>
      )}
      {!destination && (
        <div className="atlas-hint">
          <Mouse />
          {aerial ? "Drag to orbit · Shift + drag to pan" : "Drag to pan · Scroll to zoom"}
        </div>
      )}
      <Toast />
      <Modes />
    </div>
  );
}
