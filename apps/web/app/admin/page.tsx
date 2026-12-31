"use client";
import { useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Flag,
  LogOut,
  Plus,
  Save,
  Trash2,
} from "@/components/Icons";
import { Button } from "@/components/ui/button";
import { Portrait } from "@/components/Portrait";
import { isGuide, type Content } from "@/lib/game";
import "./admin.css";
type Data = Content & { revision: number };
export default function Admin() {
  const [key, setKey] = useState(""),
    [data, setData] = useState<Data>(),
    [selected, select] = useState("entrance");
  const [status, setStatus] = useState(""),
    [pending, setPending] = useState(false);
  const listing = data?.articles.some((a) => a.id === selected) ? "articles" : "places";
  const place = data?.[listing].find((p) => p.id === selected),
    mission = data?.missions.find((m) => m.id === selected);
  function edit(patch: Partial<Data>) {
    setData({ ...data!, ...patch });
    setStatus("Unsaved changes");
  }
  function steps(next: string[]) {
    edit({ missions: data!.missions.map((m) => (m.id === selected ? { ...m, steps: next } : m)) });
  }
  async function request(save = false) {
    setPending(true);
    setStatus("");
    try {
      const res = await fetch("/campus-api/" + (save ? "content" : "admin"), {
        method: save ? "PUT" : "GET",
        cache: "no-store",
        headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
        body: save ? JSON.stringify(data) : undefined,
      });
      if (!res.ok) {
        const info = (await res.json().catch(() => ({}))).detail;
        throw new Error(
          typeof info === "string"
            ? info
            : Array.isArray(info)
              ? info[0].msg
              : "Campus API unavailable",
        );
      }
      setData(await res.json());
      setStatus(save ? "Changes published" : "");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Connection failed");
    } finally {
      setPending(false);
    }
  }
  const item = (id: string, name: string, icon: React.ReactNode) => (
    <button key={id} className={selected === id ? "current" : ""} onClick={() => select(id)}>
      {icon}
      {name}
    </button>
  );
  return (
    <main className="admin">
      <header>
        <img src="/snsu-seal.png" width={48} height={48} alt="SNSU seal" />
        <strong>KampusKonek</strong>
        <span>Administration</span>
        <a href="/">
          <ArrowLeft />
          Explore
        </a>
        {data && (
          <button
            aria-label="Sign out"
            onClick={() => {
              setData(undefined);
              setKey("");
              setStatus("");
              select("entrance");
            }}
          >
            <LogOut />
          </button>
        )}
      </header>
      {!data ? (
        <form
          className="login"
          onSubmit={(e) => {
            e.preventDefault();
            request();
          }}
        >
          <h1>Campus editor</h1>
          <label>
            Administrator token
            <input
              required
              type="password"
              autoComplete="current-password"
              value={key}
              onChange={(e) => setKey(e.target.value)}
            />
          </label>
          <Button disabled={pending}>Sign in</Button>
          <p role="status">{status}</p>
        </form>
      ) : (
        <div className="workspace">
          <nav>
            <h2>Buildings &amp; guides</h2>
            {data.places.map((p) =>
              item(p.id, p.name, isGuide(p.id) ? <Portrait id={p.id} /> : <BookOpen />),
            )}
            <h2>Student guide</h2>
            {data.articles.map((p) => item(p.id, p.name, <BookOpen />))}
            <h2>Missions</h2>
            {data.missions.map((m) => item(m.id, m.name, <Flag />))}
            <button
              onClick={() => {
                const id = "tour-" + crypto.randomUUID();
                edit({
                  missions: [
                    ...data.missions,
                    { id, name: "New tour", steps: ["ronie"], badge: "New badge" },
                  ],
                });
                select(id);
              }}
            >
              <Plus />
              Add mission
            </button>
          </nav>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              request(true);
            }}
          >
            <h1>{place?.name ?? mission?.name}</h1>
            <fieldset disabled={pending}>
              {place &&
                (["name", "category", "description", "detail"] as const).map((field) => {
                  const Field =
                    field === "description" || field === "detail" ? "textarea" : "input";
                  return (
                    <label key={field}>
                      {field === "description" && isGuide(selected)
                        ? "Dialogue"
                        : field[0].toUpperCase() + field.slice(1)}
                      <Field
                        required
                        maxLength={Field === "input" ? 48 : 1200}
                        value={place[field]}
                        onChange={(e) =>
                          edit({
                            [listing]: data[listing].map((p) =>
                              p.id === selected ? { ...p, [field]: e.target.value } : p,
                            ),
                          })
                        }
                      />
                    </label>
                  );
                })}
              {mission && (
                <>
                  {(["name", "badge"] as const).map((field) => (
                    <label key={field}>
                      {field[0].toUpperCase() + field.slice(1)}
                      <input
                        required
                        maxLength={48}
                        value={mission[field]}
                        onChange={(e) =>
                          edit({
                            missions: data.missions.map((m) =>
                              m.id === selected ? { ...m, [field]: e.target.value } : m,
                            ),
                          })
                        }
                      />
                    </label>
                  ))}
                  <h2>Tour stops in order</h2>
                  {mission.steps.map((s, i) => (
                    <div className="step" key={s}>
                      <span>{i + 1}</span>
                      {data.places.find((p) => p.id === s)?.name}
                      <button
                        type="button"
                        className="ml-auto"
                        aria-label="Move up"
                        disabled={!i}
                        onClick={() => {
                          const a = [...mission.steps];
                          a.splice(i, 1);
                          a.splice(i - 1, 0, s);
                          steps(a);
                        }}
                      >
                        <ChevronUp />
                      </button>
                      <button
                        type="button"
                        aria-label="Move down"
                        disabled={i === mission.steps.length - 1}
                        onClick={() => {
                          const a = [...mission.steps];
                          a.splice(i, 1);
                          a.splice(i + 1, 0, s);
                          steps(a);
                        }}
                      >
                        <ChevronDown />
                      </button>
                      <button
                        type="button"
                        aria-label="Remove stop"
                        disabled={mission.steps.length === 1}
                        onClick={() => steps(mission.steps.filter((v) => v !== s))}
                      >
                        <Trash2 />
                      </button>
                    </div>
                  ))}
                  {mission.steps.length < data.places.length && (
                    <select
                      aria-label="Add stop"
                      value=""
                      onChange={(e) => steps([...mission.steps, e.target.value])}
                    >
                      <option value="" disabled>
                        Add a stop…
                      </option>
                      {data.places
                        .filter((p) => !mission.steps.includes(p.id))
                        .map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                    </select>
                  )}
                  {data.missions.length > 1 && (
                    <button
                      type="button"
                      className="remove-mission"
                      onClick={() => {
                        edit({ missions: data.missions.filter((m) => m.id !== selected) });
                        select("entrance");
                      }}
                    >
                      Remove mission
                    </button>
                  )}
                </>
              )}
            </fieldset>
            <div className="publish">
              <Button disabled={pending || status === "Changes published"}>
                <Save />
                Publish
              </Button>
              <p role="status">
                {status === "Changes published" && <Check />}
                {status || "Revision " + data.revision}
              </p>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
