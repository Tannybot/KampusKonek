"use client";
import { Component, useRef, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Dices,
  Footprints,
  Leaf,
  Palette,
  PersonStanding,
  Shirt,
  Smile,
  Users,
  Zap,
  X,
} from "lucide-react";
import { finishCharacter, useGame } from "@/lib/game";
import {
  accessories,
  builds,
  fabrics,
  hairColors,
  haircuts,
  outfits,
  personalities,
  preset,
  randomLook,
  skinColors,
  type Character,
} from "@/lib/character";

const FittingRoom = dynamic(() => import("@/scene/FittingRoom"), { ssr: false });
const icons = [Compass, Users, Palette, Zap, BookOpen, Leaf];
class PreviewBoundary extends Component<{ fallback: ReactNode; children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function FlatStudent({ look }: { look: Character }) {
  const skin = skinColors[look.skin],
    hair = hairColors[look.hair],
    color = fabrics[look.color];
  const long = look.cut === 3 || look.cut === 6;
  return (
    <svg viewBox="0 0 240 282" className="flat-student" role="img" aria-label="Character portrait">
      <ellipse cx="120" cy="247" rx="107" ry="20" fill="#2c443d" opacity=".2" />
      <g
        transform={`translate(120 240) scale(${[1, 0.9, 0.97, 1.12][look.build]} ${[1, 0.94, 1.05, 1][look.build]}) translate(-120 -240)`}
      >
        {long && <rect x="50" y="66" width="140" height="153" rx="57" fill={hair} />}
        {look.cut === 5 && <circle cx="125" cy="39" r="34" fill={hair} />}
        <path d="M41 236V214Q48 177 120 177T199 214V236Q120 263 41 236" fill={color} />
        {look.outfit < 2 && (
          <path
            d="M41 236V214Q46 191 70 185V244ZM199 236V214Q194 191 170 185V244Z"
            fill="#fffdf8"
          />
        )}
        {look.outfit === 2 && (
          <path
            d="M61 193 Q49 165 104 173H144Q189 171 177 195L121 215Z"
            fill={color}
            stroke="#173d4d"
            strokeWidth="6"
          />
        )}
        <rect x="98" y="151" width="44" height="47" rx="15" fill={skin} />
        <rect x="50" y="41" width="140" height="141" rx="62" fill={skin} />
        <path
          d="M52 120Q11 27 116 22Q213 18 186 118L167 84Q123 81 100 59Q91 87 61 85Z"
          fill={hair}
        />
        {look.cut === 2 &&
          [0, 1, 2, 3, 4].map((i) => (
            <circle key={i} cx={64 + i * 28} cy={47 + 8 * Math.abs(i - 2)} r="27" fill={hair} />
          ))}
        {look.cut === 0 && <path d="M52 96Q45 50 159 35Q109 90 52 96" fill={hair} />}
        {(look.cut === 1 || look.cut === 6) && (
          <path d="M120 42Q123 70 51 108V67L108 38H150L188 52V115Q142 93 120 42" fill={hair} />
        )}
        {look.cut === 4 &&
          [0, 1, 2, 3, 4].map((i) => (
            <ellipse key={i} cx={72 + 23 * i} cy={67} rx={13} ry={23 + (i % 2) * 9} fill={hair} />
          ))}
        {[88, 152].map((x) => (
          <g key={x}>
            <ellipse cx={x} cy="119" rx="10" ry="14" fill="#252032" />
            <circle cx={x - 2} cy="114" r="4" fill="white" />
            <path d={`M${x - 13} 98 q12 -8 26 0`} stroke={hair} strokeWidth={5} fill="none" />
            {look.accessory === 1 && (
              <rect
                x={x - 29}
                y="95"
                width="58"
                height="49"
                rx="13"
                stroke="#233345"
                strokeWidth={7}
                fill="none"
              />
            )}
          </g>
        ))}
        <path
          d="M103 150Q119 164 137 149"
          stroke="#792f31"
          strokeLinecap="round"
          strokeWidth="5"
          fill="none"
        />
        {look.accessory === 2 && (
          <path
            d="M44 126V90Q44 13 120 13T196 90V126"
            fill="none"
            stroke={color}
            strokeWidth="20"
            strokeLinecap="round"
          />
        )}
        {look.accessory === 3 && <path d="M39 70Q47 9 120 9T194 67L217 80H40Z" fill={color} />}
        {look.outfit === 3 && <path stroke="#fff" strokeWidth="5" d="M120 195V248" />}
        <image href="/snsu-seal.png" x="132" y="200" width="33" height="33" />
      </g>
    </svg>
  );
}
function Stepper({
  label,
  items,
  index,
  onChange,
}: {
  label: string;
  items: string[];
  index: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="char-step">
      <small>{label}</small>
      <div>
        <button
          type="button"
          aria-label={"Previous " + label.toLowerCase()}
          onClick={() => onChange((index + items.length - 1) % items.length)}
        >
          <ChevronLeft />
        </button>
        <span>{items[index]}</span>
        <button
          type="button"
          aria-label={"Next " + label.toLowerCase()}
          onClick={() => onChange((index + 1) % items.length)}
        >
          <ChevronRight />
        </button>
      </div>
    </div>
  );
}
function Swatches({
  label,
  colors,
  index,
  onChange,
}: {
  label: string;
  colors: string[];
  index: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="char-swatches">
      <small>{label}</small>
      <div>
        {colors.map((color, i) => (
          <button
            type="button"
            aria-label={label + " " + (i + 1)}
            key={color}
            aria-pressed={i === index}
            onClick={() => onChange(i)}
            title={label + " " + (i + 1)}
          >
            <span style={{ backgroundColor: color }} />
          </button>
        ))}
      </div>
    </div>
  );
}
export default function Creator() {
  const { character, flat, holder, saveFailed } = useGame();
  const [look, setLook] = useState(character ?? preset(0)),
    [nickname, setName] = useState(holder);
  const [style, setStyle] = useState(false),
    [angle, rotate] = useState(-0.22),
    [speed, pace] = useState(0);
  const [palette, setPalette] = useState(0);
  const drag = useRef<number | null>(null);
  const change = (key: keyof Character) => (value: number) =>
    setLook((c) => ({ ...c, [key]: value }));
  const fallback = <FlatStudent look={look} />;
  return (
    <main className="creator">
      <div className="studio-shell">
        <section className="char-view" aria-label="Character preview">
          <div className="studio-sky" />
          <div className="studio-brand">
            <img src="/snsu-seal.png" alt="" width={48} height={48} />
            <span>
              Kampus<b>Konek</b>
              <small>SNSU Main Campus</small>
            </span>
          </div>

          <div
            className="turntable"
            data-pose={speed}
            onPointerDown={(e) => {
              drag.current = e.clientX;
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (flat || drag.current === null || !e.currentTarget.hasPointerCapture(e.pointerId))
                return;
              const dx = e.clientX - drag.current;
              drag.current = e.clientX;
              rotate((a) => a + dx * 0.013);
            }}
            onLostPointerCapture={() => (drag.current = null)}
          >
            {flat ? (
              fallback
            ) : (
              <PreviewBoundary fallback={fallback}>
                <FittingRoom character={look} angle={angle} speed={speed} />
              </PreviewBoundary>
            )}
          </div>
          {!flat && (
            <>
              <button
                className="turn-left glass"
                aria-label="Rotate left"
                onClick={() => rotate((a) => a - Math.PI / 4)}
              >
                <ChevronLeft />
              </button>
              <button
                className="turn-right glass"
                aria-label="Rotate right"
                onClick={() => rotate((a) => a + Math.PI / 4)}
              >
                <ChevronRight />
              </button>
              <div className="preview-dock glass">
                {["Idle", "Walk", "Run"].map((name, i) => {
                  const s = [0, 3.15, 5.9][i],
                    Icon = [PersonStanding, Footprints, Zap][i];
                  return (
                    <button
                      key={name}
                      aria-label={"Preview " + name.toLowerCase()}
                      aria-pressed={speed === s}
                      onClick={() => pace(s)}
                    >
                      <Icon />
                      {name}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </section>
        <section className="char-panel">
          <div className="char-title">
            <h1>{character ? "Edit" : "Create"} your character</h1>
            {character && (
              <button
                aria-label="Cancel changes"
                onClick={() => finishCharacter(character, holder)}
              >
                <X />
              </button>
            )}
          </div>
          <nav aria-label="Character settings">
            <button aria-pressed={!style} onClick={() => setStyle(false)}>
              <Smile />
              Personality
            </button>
            <button aria-pressed={style} onClick={() => setStyle(true)}>
              <Shirt />
              Style
            </button>
          </nav>
          <div className="char-options">
            {!style ? (
              <>
                <div className="trait-grid">
                  {personalities.map((p, i) => {
                    const Icon = icons[i],
                      selected = i === look.personality;
                    return (
                      <button
                        key={p.name}
                        aria-pressed={selected}
                        onClick={() => {
                          setLook((c) => preset(i, c));
                          rotate(-0.22);
                          pace(0);
                        }}
                      >
                        <span>
                          <Icon />
                        </span>
                        {p.name}
                        {selected && (
                          <i>
                            <Check strokeWidth={3} />
                          </i>
                        )}
                      </button>
                    );
                  })}
                </div>
                <p key={look.personality} aria-live="polite">
                  {personalities[look.personality].line}
                </p>
              </>
            ) : (
              <>
                <div className="char-steppers">
                  <Stepper
                    label="Hair"
                    items={haircuts}
                    index={look.cut}
                    onChange={change("cut")}
                  />
                  <Stepper
                    label="Outfit"
                    items={outfits}
                    index={look.outfit}
                    onChange={change("outfit")}
                  />
                  <Stepper
                    label="Accessory"
                    items={accessories}
                    index={look.accessory}
                    onChange={change("accessory")}
                  />
                  <Stepper
                    label="Build"
                    items={builds}
                    index={look.build}
                    onChange={change("build")}
                  />
                </div>
                <div className="char-palette" data-group={palette}>
                  <nav aria-label="Color group" className="color-group">
                    {["Skin tone", "Hair color", "Outfit color"].map((label, i) => (
                      <button
                        key={label}
                        aria-pressed={palette === i}
                        onClick={() => setPalette(i)}
                      >
                        {label}
                      </button>
                    ))}
                  </nav>
                  <Swatches
                    label="Skin tone"
                    colors={skinColors}
                    index={look.skin}
                    onChange={change("skin")}
                  />
                  <Swatches
                    label="Hair color"
                    colors={hairColors}
                    index={look.hair}
                    onChange={change("hair")}
                  />
                  <Swatches
                    label="Outfit color"
                    colors={fabrics}
                    index={look.color}
                    onChange={change("color")}
                  />
                </div>
              </>
            )}
          </div>
          {!style && (
            <label className="char-name">
              <span>Nickname</span>
              <input
                placeholder="Optional"
                autoComplete="off"
                maxLength={28}
                value={nickname}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
          )}
          {saveFailed && (
            <p role="alert">Storage is unavailable. Your character will last for this session.</p>
          )}
          <div className="char-actions">
            {style && (
              <button
                className="shuffle"
                aria-label="Shuffle style"
                title="Shuffle style"
                onClick={() => {
                  setLook(randomLook(look));
                  setStyle(true);
                }}
              >
                <Dices />
              </button>
            )}
            <button className="primary" onClick={() => finishCharacter(look, nickname)}>
              {character ? "Save changes" : "Enter campus"} <ArrowRight />
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}
