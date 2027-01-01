import { useMemo, useState } from "react";
import Passport from "./Passport";
import { PassportStamp } from "./PassportStamp";
import { progress } from "@/lib/passport";
import { timing } from "@/lib/motion";
import { Portrait } from "./Portrait";
import { guideOrder, looks } from "@/lib/guides";
import * as Dialog from "@radix-ui/react-dialog";
import { motion, useIsPresent, useReducedMotion } from "motion/react";
import {
  ArrowLeft,
  BookOpen,
  CircleCheck,
  Compass,
  Map,
  School,
  Settings2,
  Users,
  View,
  Wave,
  RotateCw,
  Tags,
  UserRoundPen,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronRight,
  Footprints,
  MapPin,
  PlaceIcon,
  Navigation,
  Search,
  BookMarked,
  X,
} from "./Icons";
import {
  active,
  campusRoute,
  planNumber,
  travelTime,
  change,
  inRange,
  details,
  editCharacter,
  isGuide,
  locate,
  navigate,
  open,
  respawn,
  save,
  switchView,
  trackMission,
  useGame,
  type Panel,
  type Quality,
} from "@/lib/game";
import { lengthOf } from "@world/navigation";
import CampusMap from "./Map";
import { Button } from "./ui/button";

const titles = {
  map: "Campus plan",
  guides: "Meet the guides",
  menu: "SNSU Main Campus",
  directory: "Directory",
  search: "Search campus",
  place: "",
  missions: "Campus passport",
  settings: "Settings",
  help: "Controls",
};
const symbols = {
  map: Map, guides: Users, menu: School, directory: BookOpen, search: Search,
  place: MapPin, missions: BookMarked, settings: Settings2, help: Compass,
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
        <Search />
        <input
          aria-label={map ? "Find a place" : "Search campus"}
          autoFocus={panel === "search"}
          placeholder={map ? "Find a place…" : "Search campus…"}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      {!results.length && (!topics.length || map) && <p>No matches. Try “Registrar” or “Ronie”.</p>}
      <div className="listing">
        {(!guide || q) &&
          results.map(({ name, category, id }) => (
            <button className="row" data-category={category} key={id} onClick={() => details(id)}>
              {isGuide(id) ? (
                <Portrait id={id} />
              ) : (
                <span className="thumb">{map ? planNumber(id) : <PlaceIcon id={id} />}</span>
              )}
              <span>
                {name}
                {visited.includes(id) && <Check className="visit-check" />}
                <small>{category}</small>
              </span>
              <ChevronRight />
            </button>
          ))}
        {!map && (guide || q) && !!topics.length && (
          <>
            {q && <h3>Student guide</h3>}
            {topics.map((p) => (
              <details className="topic" key={p.id}>
                <summary>
                  {p.name}
                  <ChevronDown />
                </summary>
                <p>{p.description}</p>
                <p>{p.detail}</p>
                {p.url && (
                  <a href={p.url} className="external" target="_blank" rel="noreferrer">
                    {p.id === "resources" ? "CHED directory" : "Visit SNSU"}
                    <ArrowUpRight />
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
function GuidePanel() {
  const { content, visited } = useGame();
  const people = guideOrder.map((id) => content.places.find((p) => p.id === id)!);
  const met = people.filter((p) => visited.includes(p.id)).length;
  const mission = content.missions.find((m) => m.id === "meet");
  return (
    <>
      <div className="meet-progress">
        <span>{met === people.length ? "You’ve met everyone!" : "Meet each guide on campus"}</span>
        <b>
          {met} / {people.length}
        </b>
      </div>
      <div className="guide-roster">
        {people.map((p) => (
          <button
            key={p.id}
            className="guide-row"
            style={{ "--tint": looks[p.id].tint } as React.CSSProperties}
            onClick={() => details(p.id)}
          >
            <span className="guide-sprite">
              <Portrait id={p.id} />
              {visited.includes(p.id) && (
                <span className="guide-check">
                  <Check size={16} strokeWidth={3} />
                  <span className="sr-only">Met</span>
                </span>
              )}
            </span>
            <strong>{p.name}</strong>
            <small>{p.category.split(" · ").at(-1)}</small>
          </button>
        ))}
      </div>
      {mission && mission.steps.some((id) => !visited.includes(id)) && (
        <Button
          className="guide-start"
          onClick={() => {
            trackMission(mission.id);
            details(mission.steps.find((id) => !visited.includes(id))!);
          }}
        >
          <Footprints />
          {met ? "Continue" : "Start"} the guide tour
        </Button>
      )}
    </>
  );
}
function MainMenu() {
  const { flat, unavailable } = useGame();
  return (
    <>
      <button className="row" data-section="character" onClick={editCharacter}>
        <span className="thumb">
          <UserRoundPen />
        </span>
        Edit character
        <ChevronRight />
      </button>
      {(
        [
          ["guides", "Meet the guides", Users],
          ["missions", "Passport · Missions", BookMarked],
          ["directory", "Directory", BookOpen],
          ["map", "Campus plan", Map],
          ["settings", "Settings", Settings2],
          ["help", "Controls", Compass],
        ] as const
      ).map(([panel, name, Icon]) => (
        <button key={panel} className="row" data-section={panel} onClick={() => open(panel)}>
          <span className="thumb">
            <Icon />
          </span>
          {name}
          <ChevronRight />
        </button>
      ))}
      {!unavailable && (
        <button className="row" data-section="map" onClick={() => switchView(flat ? "map" : "2d")}>
          <span className="thumb">
            <View />
          </span>
          {flat ? "3D map" : "Lightweight 2D map"}
          <ChevronRight />
        </button>
      )}
    </>
  );
}
function Place({ passport }: { passport: (id: string) => void }) {
  const g = useGame(),
    { position, selected, content } = g;
  const place = content.places.find((p) => p.id === selected)!;
  const here = inRange(position, selected);
  const [discovery] = useState(here && g.tone === "success" ? g.toast : "");
  const path = useMemo(
    () => (here ? [] : campusRoute(position, selected)),
    [here, position, selected],
  );
  const { mission, next } = active(g);
  const [checkpoint, ...shared] = here
    ? [mission, ...content.missions.filter((m) => m !== mission)].filter(
        (m) => m.steps.includes(selected) && !progress(m, g.visited, g.stamps).date,
      )
    : [];
  const checkIn = checkpoint && progress(checkpoint, g.visited, g.stamps);
  return (
    <div className="details">
      {discovery && (
        <div role="status" className="discovery"><CircleCheck />{discovery}</div>
      )}
      {isGuide(selected) && <Portrait id={selected} />}
      <div className="subtitle">
        {place.category} ·{" "}
        {here
          ? "You’re here"
          : path.length
            ? travelTime(lengthOf(path)) + " auto walk"
            : "Off route"}
      </div>
      <p className={isGuide(selected) ? "greeting" : ""}>{place.description}</p>
      <p>{place.detail}</p>
      {place.url && (
        <a className="external" href={place.url} target="_blank" rel="noreferrer">
          {selected === "resources" ? "CHED directory" : "Visit SNSU"} <ArrowUpRight />
        </a>
      )}
      {!g.flat && (
        <button className="show-here" onClick={() => locate(selected)}>
          <MapPin />
          Show on map
        </button>
      )}
      {checkpoint && checkIn && (
        <button className="checkin-strip" onClick={() => passport(checkpoint.id)}>
          <PassportStamp mission={checkpoint} status={checkIn} miniature />
          <span>
            <b>{checkIn.next ? "Field note collected" : "Take stamp challenge"}</b>
            <small>
              {checkpoint.name} · {checkIn.count}/{checkpoint.steps.length} stops
            </small>
            {shared.length > 0 && (
              <small>Also counts toward {shared.map((m) => m.name).join(", ")}</small>
            )}
          </span>
          <ChevronRight />
        </button>
      )}
      <div className="actions">
        {selected === "entrance" && !g.unavailable && (
          <Button
            className="gate-start"
            onClick={() => {
              switchView("walk");
              respawn();
            }}
          >
            <Footprints />
            Start at main entrance
          </Button>
        )}
        {here ? (
          <>
            {checkIn && !checkIn.next ? null : next ? (
              <Button onClick={() => navigate(next.id, true)}>
                <Navigation />
                Next · {next.name}
              </Button>
            ) : (
              <Button onClick={() => passport(mission.id)}>View passport</Button>
            )}
            <Button variant="secondary" onClick={() => open(null)}>
              Keep exploring
            </Button>
          </>
        ) : (
          <>
            <Button
              variant={selected === "entrance" && !g.unavailable ? "secondary" : "default"}
              onClick={() => navigate(selected)}
            >
              <Navigation />
              Navigate
            </Button>
            <Button variant="secondary" onClick={() => navigate(selected, true)}>
              <Footprints />
              Walk here
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
function Settings() {
  const { flat, quality, showMarkers, unavailable, view } = useGame();
  return (
    <>
      <button className="row" data-section="character" onClick={editCharacter}>
        <span className="thumb"><UserRoundPen /></span>
        Edit character
        <ChevronRight />
      </button>
      <h3>View</h3>
      <div className="switch view-switch">
        {["Map", "Walk", "Aerial", "2D map"].map((name, i) => (
          <button
            disabled={unavailable && i !== 3}
            key={name}
            aria-pressed={
              i === 3 ? flat : !flat && view === (["map", "walk", "aerial"] as const)[i]
            }
            onClick={() => {
              switchView((["map", "walk", "aerial", "2d"] as const)[i]);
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
            aria-pressed={showMarkers}
            onClick={() => {
              change({ showMarkers: !showMarkers });
              save();
            }}
          >
            <span className="thumb"><Tags /></span>
            Walk markers<em>{showMarkers ? "On" : "Off"}</em>
          </button>
        </>
      )}
      <button className="row" data-section="guides" onClick={() => open("guides")}>
        <span className="thumb"><Users /></span>
        Meet the guides
        <ChevronRight />
      </button>
      <button className="row" data-section="help" onClick={() => open("help")}>
        <span className="thumb"><Compass /></span>
        Controls &amp; help
        <ChevronRight />
      </button>
      <button className="row" data-section="map" onClick={respawn}>
        <span className="thumb"><RotateCw /></span>
        Return to start
        <ChevronRight />
      </button>
    </>
  );
}
export default function Panels({ panel }: { panel: NonNullable<Panel> }) {
  const selected = useGame((s) => s.selected);
  const reduced = useReducedMotion();
  const present = useIsPresent();
  const Icon = panel === "place" && isGuide(selected) ? Wave : symbols[panel];
  const [previous, setPrevious] = useState<Panel>(null);
  const [page, setPage] = useState("");
  const name = useGame((g) =>
    panel === "place" ? g.content.places.find((p) => p.id === selected)?.name : titles[panel],
  );
  const wide = panel === "map";
  return (
    <Dialog.Root
      open={present}
      onOpenChange={(v) => {
        if (!v) {
          open(null);
          setPrevious(null);
        }
      }}
    >
      <Dialog.Portal forceMount>
        <Dialog.Overlay asChild>
          <motion.div
            className="veil"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : timing.exit }}
          />
        </Dialog.Overlay>
        <Dialog.Content
          asChild
          aria-describedby={undefined}
          onOpenAutoFocus={(e) => {
            if (panel === "search") e.preventDefault();
          }}
        >
          <motion.section
            inert={!present}
            aria-hidden={!present || undefined}
            className={"panel " + (wide ? "wide" : panel === "missions" ? "passport" : "")}
            data-panel={panel}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8, transition: { duration: reduced ? 0 : timing.exit } }}
            transition={{ opacity: { duration: reduced ? 0 : timing.fade }, y: timing.sheet }}
            onClickCapture={() => {
              if (panel !== "place" && panel !== "help") setPrevious(panel);
            }}
          >
            {panel === "missions" ? (
              <Passport selected={page} select={setPage} />
            ) : (
              <>
                <header>
                  {(panel === "place" || panel === "help") && previous && (
                    <button aria-label="Back" onClick={() => open(previous)}>
                      <ArrowLeft />
                    </button>
                  )}
                  <span key={panel} className="panel-icon"><Icon /></span>
                  <Dialog.Title>{name}</Dialog.Title>
                  <Dialog.Close aria-label="Close">
                    <X />
                  </Dialog.Close>
                </header>
                <div className="scroll" key={panel}>
                  {wide && (
                    <div className="split">
                      <CampusMap />
                      <Directory map />
                    </div>
                  )}
                  {panel === "menu" && <MainMenu />}
                  {panel === "guides" && <GuidePanel />}
                  {panel === "place" && (
                    <Place
                      key={selected}
                      passport={(id) => {
                        setPage(id);
                        open("missions");
                      }}
                    />
                  )}
                  {(panel === "search" || panel === "directory") && <Directory />}

                  {panel === "settings" && <Settings />}
                  {panel === "help" && (
                    <div className="control-guide">
                      <div className="shortcuts">
                        <span><kbd>M</kbd> Plan</span>
                        <span><kbd>P</kbd> Passport</span>
                        <span><kbd>I</kbd> Directory</span>
                        <span><kbd>/</kbd> Search</span>
                      </div>
                      <h3><Footprints /> Move</h3>
                      <p>
                        Click or tap open ground in Walk or 2D. For manual control, use WASD, the
                        arrow keys or the joystick. Drag near the joystick to move it under your
                        thumb. Hold Shift or the footprints to run.
                      </p>
                      <h3><View /> Look around</h3>
                      <p>
                        Drag the scene or press J and L to turn. Scroll to zoom and press R to
                        center the camera.
                      </p>
                      <h3><Map /> Map and aerial views</h3>
                      <p>
                        Drag to pan in Map or orbit and tilt in Aerial. In Aerial, pan with two
                        fingers or Shift and drag. Pinch or scroll to zoom. The compass aligns
                        with the plan, where 0° points to the top.
                      </p>
                      <h3><Wave /> Explore a stop</h3>
                      <p>
                        Choose Navigate for a trail or Walk here to move automatically. Manual
                        movement pauses auto walk. Press E or tap the prompt at a stop to check in.
                      </p>
                      <h3><BookMarked /> Collect stamps</h3>
                      <p>
                        Start a mission in your passport. Collect field notes at each stop, then
                        drag the stamp onto your answer or select a choice. Progress stays on this
                        device.
                      </p>
                      <h3><Compass /> Gamepad</h3>
                      <p>
                        Move with the left stick and look with the right. Hold the right trigger
                        to run and press the bottom face button to interact.
                      </p>
                      <p>Walk times apply to the simulation. Confirm actual entrances and routes on campus.</p>
                    </div>
                  )}
                  <footer>Based on the SNSU plan · Virtual routes only</footer>
                </div>
              </>
            )}
          </motion.section>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
