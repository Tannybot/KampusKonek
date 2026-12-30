import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { motion } from "motion/react";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  ChevronRight,
  Footprints,
  MapPin,
  MessageCircleMore,
  Navigation,
  Search,
  Trophy,
  X,
} from "lucide-react";
import {
  active,
  planNumber,
  travelTime,
  change,
  inRange,
  details,
  isGuide,
  navigate,
  open,
  read,
  respawn,
  save,
  useGame,
  type Panel,
  type Quality,
} from "@/lib/game";
import layout from "@world/layout.json";
import { route, lengthOf } from "@world/navigation";
import CampusMap from "./Map";
import { Button } from "./ui/button";

const titles = {
  map: "Campus map",
  directory: "Directory",
  search: "Search campus",
  place: "",
  missions: "Missions",
  settings: "Settings",
  help: "Controls",
};
function Directory({ map = false }: { map?: boolean }) {
  const { content, visited, panel } = useGame();
  const [query, setQuery] = useState("");
  const [guide, setGuide] = useState(false);
  const q = query.toLowerCase().trim();
  const results = content.places.filter((p) =>
    [p.name, p.category].join(" ").toLowerCase().includes(q),
  );
  const topics = content.articles.filter((p) =>
    [p.name, p.category, p.description, p.detail].join(" ").toLowerCase().includes(q),
  );
  return (
    <div className="directory">
      {!map && !q && (
        <div className="switch">
          <button aria-pressed={!guide} onClick={() => setGuide(false)}>
            Places
          </button>
          <button aria-pressed={guide} onClick={() => setGuide(true)}>
            Student guide
          </button>
        </div>
      )}
      <label className="field">
        <Search size={18} />
        <input
          autoFocus={panel === "search"}
          placeholder={map ? "Find a place…" : "Search campus…"}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      {!results.length && (!topics.length || map) && <p>No matches. Try “Registrar” or “Maya”.</p>}
      <div className="listing">
        {(!guide || q) &&
          results.map(({ name, category, id }) => (
            <button className="row" key={id} onClick={() => details(id)}>
              <span className="thumb">
                {isGuide(id) ? (
                  <MessageCircleMore size={20} />
                ) : map ? (
                  planNumber(id)
                ) : (
                  <MapPin size={19} />
                )}
              </span>
              <span>
                {name}
                {visited.includes(id) && <Check className="inline ml-1 text-green-700" size={14} />}
                <small>{category}</small>
              </span>
              <ChevronRight size={16} />
            </button>
          ))}
        {!map && (guide || q) && !!topics.length && (
          <>
            {q && <h3>Student guide</h3>}
            {topics.map((p) => (
              <details className="topic" key={p.id}>
                <summary>{p.name}</summary>
                <p>{p.description}</p>
                <p>{p.detail}</p>
                {p.url && (
                  <a href={p.url} className="external" target="_blank" rel="noreferrer">
                    {p.id === "resources" ? "CHED directory" : "Visit SNSU"}
                    <ArrowUpRight size={15} />
                  </a>
                )}
              </details>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
function Place() {
  const g = useGame(),
    { position, selected, content } = g;
  const place = content.places.find((p) => p.id === selected)!;
  const here = inRange(position, selected);
  const path = route(layout, position, selected);
  const { next } = active(g);
  return (
    <div className="details">
      <div className="subtitle">
        {place.category} ·{" "}
        {here
          ? "You’re here"
          : path.length
            ? travelTime(lengthOf(path)) + " auto walk"
            : "Off route"}
      </div>
      <p>{place.description}</p>
      <p>{place.detail}</p>
      {place.url && (
        <a className="external" href={place.url} target="_blank" rel="noreferrer">
          {selected === "resources" ? "CHED directory" : "Visit SNSU"} <ArrowUpRight size={16} />
        </a>
      )}
      <div className="actions">
        {here ? (
          <>
            {next ? (
              <Button onClick={() => navigate(next.id)}>
                <Navigation size={17} />
                Next · {next.name}
              </Button>
            ) : (
              <Button onClick={() => open("missions")}>View missions</Button>
            )}
            <Button variant="secondary" onClick={() => open(null)}>
              Keep exploring
            </Button>
          </>
        ) : (
          <>
            <Button onClick={() => navigate(selected)}>
              <Navigation size={17} />
              Navigate
            </Button>
            <Button variant="secondary" onClick={() => navigate(selected, true)}>
              <Footprints size={17} />
              Walk here
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
function Missions() {
  const g = useGame(),
    { content, visited } = g;
  const [id, setId] = useState(active(g).mission.id);
  const { mission, next } = active({ ...g, mission: id });
  return (
    <>
      {content.missions.map((m) => {
        const done = m.steps.filter((s) => visited.includes(s)).length;
        return (
          <button
            className={"mission row " + (m.id === id ? "chosen" : "")}
            key={m.id}
            onClick={() => setId(m.id)}
          >
            <span className="thumb">
              <Trophy size={20} />
            </span>
            <span>
              {m.name}
              <small>
                {m.badge}
                {done === m.steps.length ? " · Earned" : ""}
              </small>
            </span>
            <em>
              {done}/{m.steps.length}
            </em>
          </button>
        );
      })}
      <h3>Stops</h3>
      {mission.steps.map((s, i) => (
        <button className="step" key={s} onClick={() => details(s)}>
          <span>{visited.includes(s) ? <Check size={14} /> : i + 1}</span>
          {content.places.find((p) => p.id === s)?.name}
          <ChevronRight size={16} />
        </button>
      ))}
      {next ? (
        <Button
          className="w-full mt-4"
          onClick={() => {
            change({ mission: id });
            save();
            navigate(next.id);
          }}
        >
          Guide me to {next.name}
          <Navigation size={17} />
        </Button>
      ) : (
        <p>All stops discovered. You earned the {mission.badge} badge!</p>
      )}
    </>
  );
}
function Settings() {
  const { flat, quality, showMarkers, unavailable } = useGame();
  return (
    <>
      <h3>View</h3>
      <div className="switch">
        {["3D world", "2D map"].map((name, i) => (
          <button
            disabled={unavailable && !i}
            key={name}
            aria-pressed={flat === !!i}
            onClick={() => {
              change({ flat: !!i });
              save();
              open(null);
            }}
          >
            {name}
          </button>
        ))}
      </div>
      {unavailable && (
        <p>WebGL is unavailable. You can still explore and complete missions in 2D.</p>
      )}
      {!flat && (
        <>
          <h3>Graphics quality</h3>
          <div className="switch">
            {(["Auto", "Low", "High"] as Quality[]).map((q) => (
              <button
                key={q}
                aria-pressed={quality === q}
                onClick={() => {
                  change({ quality: q });
                  save();
                }}
              >
                {q}
              </button>
            ))}
          </div>
          <button
            className="row"
            onClick={() => {
              change({ showMarkers: !showMarkers });
              save();
            }}
          >
            Show nearby markers<em>{showMarkers ? "On" : "Off"}</em>
          </button>
        </>
      )}
      <button className="row" onClick={() => open("help")}>
        Controls &amp; help
        <ChevronRight />
      </button>
      <button className="row" onClick={respawn}>
        Return to start
        <ChevronRight />
      </button>
      <p>Explore. Discover. Connect. Belong.</p>
    </>
  );
}
export default function Panels() {
  const panel = useGame((s) => s.panel),
    selected = useGame((s) => s.selected);
  const [previous, setPrevious] = useState<Panel>(null);
  if (!panel) return null;
  const name =
    panel === "place" ? read().content.places.find((p) => p.id === selected)?.name : titles[panel];
  const wide = panel === "map";
  return (
    <Dialog.Root
      open
      onOpenChange={(v) => {
        if (!v) {
          open(null);
          setPrevious(null);
        }
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="veil" />
        <Dialog.Content
          asChild
          aria-describedby={undefined}
          onOpenAutoFocus={(e) => {
            if (panel === "search") e.preventDefault();
          }}
        >
          <motion.section
            className={"panel " + (wide ? "wide" : "")}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.17 }}
            onClickCapture={() => {
              if (panel !== "place" && panel !== "help") setPrevious(panel);
            }}
          >
            <header>
              {(panel === "place" || panel === "help") && previous && (
                <button aria-label="Back" onClick={() => open(previous)}>
                  <ArrowLeft size={20} />
                </button>
              )}
              <Dialog.Title>{name}</Dialog.Title>
              <Dialog.Close aria-label="Close">
                <X size={20} />
              </Dialog.Close>
            </header>
            <div className="scroll" key={panel}>
              {wide && (
                <div className="split">
                  <CampusMap />
                  <Directory map />
                </div>
              )}
              {panel === "place" && <Place />}
              {(panel === "search" || panel === "directory") && <Directory />}
              {panel === "missions" && <Missions />}
              {panel === "settings" && <Settings />}
              {panel === "help" && (
                <>
                  <p>
                    Use WASD to move and hold Shift to run. Drag to look around, use the wheel to
                    zoom and press R to center the camera.
                  </p>
                  <p>
                    On touchscreens, drag the joystick to move, swipe the scene to look around and
                    hold the footprints to run.
                  </p>
                  <p>
                    Press E or tap the prompt near a stop to discover it. Choose Navigate for a
                    trail or Walk here to move automatically. Moving manually pauses the walk.
                  </p>
                  <p>
                    Headings follow the plan. 0° points to the top of the image. Auto walk times
                    describe the simulation. Confirm actual entrances and routes on campus.
                  </p>
                  <p>M · Map　 P · Missions　 I · Directory　 / · Search</p>
                </>
              )}
              <footer>Based on the SNSU plan · Virtual routes only</footer>
            </div>
          </motion.section>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
