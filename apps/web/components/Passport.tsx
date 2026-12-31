import { personalities } from "@/lib/character";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import layout from "@world/layout.json";
import { lengthOf, route } from "@world/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  BookOpen,
  Check,
  ChevronRight,
  Footprints,
  MapPin,
  Pencil,
  PlaceIcon,
  Stamp,
  X,
} from "@/components/Icons";
import {
  active,
  answerChallenge,
  change,
  details,
  inRange,
  isGuide,
  navigate,
  save,
  trackMission,
  travelTime,
  useGame,
} from "@/lib/game";
import { collection, stampKey } from "@/lib/passport";
import { Portrait } from "./Portrait";
import { PassportStamp } from "./PassportStamp";
import { StampChallenge } from "./StampChallenge";

const hosts = new Map([
  ["freshman", "ronie"],
  ["services", "alexander"],
  ["studies", "bob"],
  ["north", "kenn"],
  ["meet", "mj-luis"],
]);
const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});
type Page = ReturnType<typeof collection>["pages"][number];

function Holder() {
  const character = useGame((g) => g.character);
  const holder = useGame((g) => g.holder);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(holder);
  return editing ? (
    <form
      className="passport-editor"
      onSubmit={(e) => {
        e.preventDefault();
        change({ holder: name.trim() });
        save();
        setEditing(false);
      }}
    >
      <input
        autoFocus
        aria-label="Passport nickname"
        placeholder="Your nickname"
        value={name}
        maxLength={28}
        onChange={(e) => setName(e.target.value)}
      />
      <button type="submit" aria-label="Save nickname">
        <Check />
      </button>
      <button type="button" aria-label="Cancel edit" onClick={() => setEditing(false)}>
        <X />
      </button>
    </form>
  ) : (
    <button
      className="passport-name"
      aria-label="Edit passport name"
      onClick={() => {
        setName(holder);
        setEditing(true);
      }}
    >
      <span>
        <small>
          Passport holder{character && " · " + personalities[character.personality].name}
        </small>
        <b>{holder || "Add your name"}</b>
      </span>
      <Pencil />
    </button>
  );
}

function MissionIndex({
  pages,
  current,
  select,
}: {
  pages: Page[];
  current: string;
  select: (id: string) => void;
}) {
  return (
    <section className="passport-index">
      <Holder />
      <div className="passport-label">Choose a mission</div>
      {pages.map((page) => {
        const { mission: m, count, date, next } = page;
        return (
          <button
            className={"passport-row" + (m.id === current ? " chosen" : "")}
            aria-pressed={current === m.id}
            key={m.id}
            onClick={() => select(m.id)}
          >
            <PassportStamp mission={m} status={page} miniature />
            <span>
              <b>{m.name}</b>
              <small>
                {date
                  ? "Stamped"
                  : !next
                    ? "Stamp challenge ready"
                    : count + " / " + m.steps.length + " stops"}
              </small>
            </span>
            {date ? <BadgeCheck /> : !next ? <Stamp /> : <ChevronRight />}
          </button>
        );
      })}
      <div className="passport-note">
        Each stop adds ink and a field note. Use your notes to solve the stamp challenge.
      </div>
    </section>
  );
}

function StampBook({ pages, select }: { pages: Page[]; select: (id: string) => void }) {
  const holder = useGame((g) => g.holder);
  return (
    <div className="passport-album">
      <div className="passport-label">
        {holder ? holder + " · " : ""}
        {pages.every((p) => p.date) ? "Passport complete" : "Stamp collection"}
      </div>
      <div className="passport-grid">
        {pages.map((page) => {
          const { mission: m, date, next, count } = page;
          return (
            <button
              key={m.id}
              className={"stamp-slot" + (date ? " collected" : "")}
              onClick={() => select(m.id)}
            >
              <PassportStamp mission={m} status={page} />
              <b>{m.badge}</b>
              <small>
                {date
                  ? dateFormat.format(date)
                  : next
                    ? count + " / " + m.steps.length + " stops"
                    : "Take challenge"}
              </small>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Checkpoints({ page, start }: { page: Page; start: boolean }) {
  const { content, visited, position } = useGame();
  const { mission, count, next } = page;
  const place = content.places.find((p) => p.id === next);
  const here = next && inRange(position, next);
  const path = useMemo(
    () => (next && !here ? route(layout, position, next) : []),
    [here, next, position],
  );
  const list = useRef<HTMLDivElement>(null);
  // Returning to a long route should show the next stop and its preceding note.
  useLayoutEffect(() => {
    const el = list.current;
    const upcoming = el?.querySelector<HTMLElement>(".upcoming");
    if (!el || !upcoming) return;
    const resize = new ResizeObserver(() => {
      const previous = upcoming.previousElementSibling as HTMLElement | null;
      const end = upcoming.offsetTop + upcoming.offsetHeight;
      const start = previous && end - previous.offsetTop <= el.clientHeight ? previous : upcoming;
      el.scrollTop = end <= el.clientHeight ? 0 : start.offsetTop;
    });
    resize.observe(el);
    return () => resize.disconnect();
  }, [next]);
  return (
    <>
      <div className="passport-counter">
        <span>{start ? `${count} of ${mission.steps.length} stops visited` : "Field notes"}</span>
        <span>
          {start
            ? Math.round((count / mission.steps.length) * 100) + "%"
            : count + " stops visited"}
        </span>
      </div>
      <div className="passport-progress" aria-hidden="true">
        {mission.steps.map((id) => (
          <i key={id} data-filled={visited.includes(id)} />
        ))}
      </div>
      <div className="checkpoint-list" ref={list}>
        {mission.steps.map((id, i) => {
          const p = content.places.find((p) => p.id === id)!;
          const done = visited.includes(id);
          return (
            <button
              key={id}
              className={"checkpoint" + (done ? " checked" : id === next ? " upcoming" : "")}
              onClick={() => {
                trackMission(mission.id);
                details(id);
              }}
            >
              <span className="checkpoint-index">
                {done ? (
                  <>
                    <Check size={20} />
                    <span className="sr-only">Visited</span>
                  </>
                ) : (
                  i + 1
                )}
              </span>
              {isGuide(id) ? <Portrait id={id} /> : <PlaceIcon id={id} />}
              <span className="checkpoint-place">
                {p.name}
                {done && (
                  <small className="field-note">{isGuide(id) ? p.category : p.description}</small>
                )}
              </span>
              {id === next && <small>Next</small>}
              <ChevronRight size={18} />
            </button>
          );
        })}
      </div>
      {start && place && (
        <button
          className="passport-cta"
          onClick={() => {
            trackMission(mission.id);
            navigate(next, true);
          }}
        >
          {here ? <MapPin /> : <Footprints />}
          <span>
            {here ? "Check in" : count ? "Continue mission" : "Start mission"} · {place.name}
            {path.length > 0 && <small>Auto walk · {travelTime(lengthOf(path))}</small>}
          </span>
          <ArrowRight />
        </button>
      )}
    </>
  );
}

function MissionPage({
  page,
  number,
  back,
  book,
  nextMission,
}: {
  page: Page;
  number: number;
  back: () => void;
  book: () => void;
  nextMission?: () => void;
}) {
  const { mission: m, date, next } = page;
  const host = hosts.get(m.id);
  const [tried, setTried] = useState<string[]>([]);
  const [review, setReview] = useState(false);
  const [fresh, setFresh] = useState(false);
  return (
    <section className="mission-page">
      <button className="passport-back" onClick={back}>
        <ArrowLeft /> All missions
      </button>
      <div className="mission-heading" data-route={!!next}>
        <div>
          <div className="passport-label">Mission {String(number).padStart(2, "0")}</div>
          <h3>{m.name}</h3>
          <small>
            <BadgeCheck size={18} />
            {!next ? "Earned · " : ""}
            {m.badge}
          </small>
        </div>
        {!!next && <PassportStamp mission={m} status={page} />}
        {host && <Portrait id={host} />}
      </div>
      {next || review ? (
        <Checkpoints page={page} start={!!next} />
      ) : date ? (
        <div className="passport-award" role="status">
          <div className={fresh ? "new-stamp" : ""}>
            <PassportStamp mission={m} status={page} />
          </div>
          <strong>{fresh ? "Stamp collected!" : m.badge}</strong>
          <small>{dateFormat.format(date)} · SNSU Main Campus</small>
          <button className="passport-cta" onClick={book}>
            <Stamp /> View my stamps
          </button>
          {nextMission && (
            <button className="passport-link" onClick={nextMission}>
              Next mission <ArrowRight />
            </button>
          )}
        </div>
      ) : (
        <StampChallenge
          mission={m}
          tried={tried}
          answer={(id) => {
            if (answerChallenge(m.id, id)) setFresh(true);
            else setTried([...tried, id]);
          }}
        />
      )}
      {!next && (
        <button className="passport-review" onClick={() => setReview(!review)}>
          {review ? (date ? "Back to stamp" : "Back to challenge") : "Review stops"}
        </button>
      )}
    </section>
  );
}

export default function Passport({
  selected,
  select,
}: {
  selected: string;
  select: (id: string) => void;
}) {
  const game = useGame();
  const { content, visited, stamps, saveFailed } = game;
  const { pages, earned } = collection(content, visited, stamps);
  const current =
    pages.find((p) => p.mission.id === selected) ??
    pages.find((p) => p.mission.id === active(game).mission.id) ??
    pages[0];
  const [book, setBook] = useState(false);
  const index = pages.indexOf(current);
  const nextPage = [...pages.slice(index + 1), ...pages.slice(0, index)].find((p) => !p.date);
  const show = (id: string) => {
    select(id);
    setBook(false);
  };
  return (
    <>
      <header className="passport-header">
        <img src="/snsu-seal.png" alt="" width={48} height={48} />
        <div>
          <small>SNSU Main Campus</small>
          <Dialog.Title>Campus passport</Dialog.Title>
        </div>
        <Dialog.Close aria-label="Close">
          <X />
        </Dialog.Close>
        <nav aria-label="Passport pages">
          <button aria-pressed={!book} onClick={() => show("")}>
            <BookOpen />
            Missions
          </button>
          <button aria-pressed={book} onClick={() => setBook(true)}>
            <Stamp />
            My stamps{" "}
            <b>
              {earned}/{pages.length}
            </b>
          </button>
        </nav>
      </header>
      <div className="passport-paper" data-detail={!!selected} key={book ? "album" : "missions"}>
        {book ? (
          <StampBook pages={pages} select={show} />
        ) : (
          <>
            <MissionIndex pages={pages} current={current.mission.id} select={show} />
            <MissionPage
              key={stampKey(current.mission)}
              page={current}
              number={index + 1}
              back={() => show("")}
              book={() => setBook(true)}
              nextMission={nextPage ? () => show(nextPage.mission.id) : undefined}
            />
          </>
        )}
      </div>
      {saveFailed && (
        <div role="alert" className="passport-warning">
          Device storage is unavailable. This passport will last for this session.
        </div>
      )}
    </>
  );
}
