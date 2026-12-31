import type { SVGProps } from "react";

type Props = SVGProps<SVGSVGElement> & { size?: number };

// 24-unit artboard, rounded outlines, translucent wash and a small sun-gold detail.
// Every glyph inherits the surrounding label's ink, including on dark surfaces.
function glyph(line: string, wash?: string, accent?: string) {
  return function CampusIcon({ size = 24, className = "", ...props }: Props) {
    return (
      <svg
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
        className={"kk-icon " + className}
        {...props}
      >
        {wash && <path d={wash} fill="currentColor" fillOpacity=".14" stroke="none" />}
        {accent && <path d={accent} fill="var(--sun, #ffbf39)" stroke="none" />}
        <path d={line} />
      </svg>
    );
  };
}

const star = "M18 1q.5 4 4.5 4.5Q18.5 6 18 10q-.5-4-4.5-4.5Q17.5 5 18 1Z";
const book = "M2 5q5-2 10 1 5-3 10-1v14q-5-2-10 1-5-3-10-1Z";
const shirt = "M8 3 2 6l2 6 3-1v10h10V11l3 1 2-6-6-3";
const pin = "M12 22C9 19 4 14 4 10a8 8 0 1 1 16 0c0 4-5 9-8 12Z";
const circle = "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0Z";
const map = "M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3Z";
const bolt = "M14 2 4 14h7l-1 8 10-13h-7Z";
const frame = "M3 9V5q0-2 2-2h4m6 0h4q2 0 2 2v4m0 6v4q0 2-2 2h-4m-6 0H5q-2 0-2-2v-4";
export const ArrowRight = glyph("M3 12h17m-7-7 7 7-7 7");
export const ArrowLeft = glyph("M21 12H4m7 7-7-7 7-7");
export const ArrowUp = glyph("M12 21V4m-7 7 7-7 7 7");
export const ArrowUpRight = glyph("M5 19 19 5M7 5h12v12");
export const ChevronLeft = glyph("m15 5-7 7 7 7");
export const ChevronRight = glyph("m9 5 7 7-7 7");
export const ChevronDown = glyph("m5 9 7 7 7-7");
export const ChevronUp = glyph("m5 15 7-7 7 7");
export const Plus = glyph("M4 12h16M12 4v16");
export const Minus = glyph("M4 12h16");
export const X = glyph("M5 5l14 14M19 5 5 19");
export const Check = glyph("m4 12 5 5L20 6");
export const CircleCheck = glyph(circle + "m-13 0 3 3 5-6", circle);
export const Menu = glyph("M3 6h18M3 12h13M3 18h18", undefined, "M19 10h3v4h-3z");
export const Settings2 = glyph(
  "M3 7h3m6 0h9M3 17h9m6 0h3M12 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0Zm6 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z",
  undefined,
  "M12 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z",
);
export const Maximize = glyph(frame);
export const Expand = glyph("M3 10V3h7M3 3l7 7m11 4v7h-7m7 0-7-7M3 16v5h5M16 3h5v5");
export const Minimize = glyph("M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6");
export const Scan = glyph(frame + "M12 8v8m-4-4h8");
export const Search = glyph(
  "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM15 15l6 6M7 10q0-3 3-3",
  "M16 6q0 9-12 7 7 8 12 0Z",
);
export const RotateCw = glyph("M20 4v6h-6m6-1a8.5 8.5 0 1 0 0 6");
export const View = glyph(
  "M2 12Q12-3 22 12 12 27 2 12ZM16 12a4 4 0 1 0-8 0 4 4 0 1 0 8 0Z",
  circle,
);
export const Play = glyph("M6 4q0-2 2-1l13 9-13 9q-2 1-2-1Z", "M6 4v16l14-8Z");
export const Pause = glyph("M5 4h4v16H5zm10 0h4v16h-4Z", "M5 4h4v16H5zm10 0h4v16h-4Z");
export const Mouse = glyph(
  "M5 10a7 7 0 0 1 14 0v4a7 7 0 0 1-14 0Zm7-7v8M5 11h14",
  "M5 11V9q1-6 7-6v8Z",
);
export const BookOpen = glyph(book + "M12 6v14M5 9l4 1m-4 3 4 1", book, "M15 4v9l2-2 2 1V4Z");
export const BookMarked = glyph(
  "M17 3H6q-2 0-2 2v14q0 2 2 2h14V5q0-2-3-2ZM4 18q0-2 3-2h13M9 3v13",
  "M4 5h5v11H4Z",
  "M12 4h5v9l-2-2-3 2Z",
);
export const Flag = glyph(
  "M5 22V4q4-3 8-1t8 0v11q-4 2-8 0t-8 1",
  "M5 6v9q4-3 9 0l7-2V5Z",
  "M6 4q4-2 8 0v9q-4-2-8 1Z",
);
export const Compass = glyph(
  "M20 10a9 9 0 1 1-7-6M15 9l-2.5 6L6 18l3-6.5Z",
  "M3 10q2 11 16 6Q9 28 3 16Z",
  star + "M15 9l-2.5 6-3.5-3.5Z",
);
export const Navigation = glyph("M3 11 21 3l-8 18-2-8Z", "M21 3 11 13l2 8Z");
export function Navigation2() {
  return (
    <svg className="kk-icon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
      <path d="M5 12 11 1q1-2 2 0l6 11Z" fill="#d84e38" stroke="none" />
      <path d="M5 12h14l-6 11q-1 2-2 0Z" fill="#12483c" stroke="none" />
    </svg>
  );
}
export const Map = glyph(map + "M9 3v15m6-12v15", map, "M15 6l6-3v5l-6 3Z");
export const MapPin = glyph(pin + "M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z", pin, "M9 7h6v6H9Z");
export const MapPinned = glyph(
  "M7 12H4l-2 9 7-2 6 2 7-2-2-7h-3m-5 4Q2 6 9 3a6 6 0 0 1 6 0q7 3-3 13Zm0-9v1",
  map,
  "M8 4h8v5l-4 6-4-6Z",
);
export const Drone = glyph(
  "M3 8a3 3 0 1 1 4-4m10 0a3 3 0 1 1 4 4M3 16a3 3 0 1 0 4 4m10 0a3 3 0 1 0 4-4M5 5l4 5m10-5-4 5m4 9-4-5M5 19l4-5M8 10h8v4H8Z",
  undefined,
  "M8 10h8v4H8Z",
);
export const Axis3d = glyph("M12 2v11l9 5m-18 0 9-5M9 5l3-3 3 3M4 14l-1 4 4 1m13-5 1 4-4 1");
export const Tags = glyph("M2 4h10l8 8-9 9-9-9ZM6 8h1m9-5 6 6", "M2 4h10l8 8-9 9-9-9Z");
export const Footprints = glyph(
  "M4 14C.5 3 10 1 10 9l-1 5ZM5 17h4v2a2 2 0 1 1-4 0Zm10-6C11 3 18-2 20 6v4Zm0 3 5-1v2q0 4-4 2Z",
  "M4 14C.5 3 10 1 10 9l-1 5Z",
  "M15 11C11 3 18-2 20 6v4Z",
);
export const PersonStanding = glyph(
  "M9 5a3 3 0 1 1 6 0 3 3 0 1 1-6 0Zm-5 7q8-4 16 0m-8-2v5l-4 6m4-6 4 6",
);
export const Wave = glyph(
  "M7 12 4 8q-1-2 1-3l4 4-2-5q0-3 2-2l4 6-1-5q1-2 2-1l3 7 1-3q2-1 2 1v6q-1 8-8 8-4 0-9-7-1-3 2-3l4 3",
  undefined,
  "M1 2h3v2H1ZM20 18h3v3h-3Z",
);
export const Zap = glyph(bolt, undefined, bolt);
export const Sparkles = glyph("M10 4Q9 12 2 13q7 1 8 9 2-8 8-9-6-1-8-9Z", undefined, star);
export const Smile = glyph(circle + "M9 10v1m6-1v1m-7 3q4 5 8 0", circle);
export const Users = glyph(
  "M4 9a4 4 0 1 1 8 0 4 4 0 1 1-8 0ZM2 20q0-5 6-5t6 5Zm13-8q6-2 2-6m0 9q5 0 5 5h-5",
  "M2 20q0-5 6-5t6 5Z",
  star,
);
export const UsersRound = glyph(
  "M8 8a4 4 0 1 1 8 0 4 4 0 1 1-8 0ZM5 21q0-6 7-6t7 6ZM5 6q-5 3 0 6m14-6q5 3 0 6M2 18l1-2m19 2-1-2",
  "M5 21q0-6 7-6t7 6Z",
);
export const Palette = glyph(
  "M12 2a10 10 0 1 0 0 20c7 0-1-7 5-7 8 0 5-13-5-13ZM7 10v.3m4-4v.3m5 2v.3M7 15v.3",
  "M3 8q0 11 12 10-1 6-8 2-6-3-4-12Z",
  "M13 8a3 3 0 1 0 6 0 3 3 0 1 0-6 0Z",
);
export const Leaf = glyph(
  "M5 18Q-1 5 14 5q4 0 6-3 4 20-13 17m-4 3 12-12m-6 6v-5",
  "M5 18Q-1 5 14 5l6-3Q9 13 5 18Z",
  "M2 2q6 0 6 5-6 0-6-5Z",
);
export const Dices = glyph(
  "M3 10h11v11H3ZM6 13h.1m5 5h.1M8 6l5-4 9 8-5 5m-3-8h.1",
  "M3 10h11v11H3Z",
);
export const Shirt = glyph(shirt + "q-4 6-8 0M12 7v14m2-11h2", shirt + "Z");
export const Blouse = glyph(
  shirt + "Q12 9 8 3M4 10l3-1m10 0 3 1",
  shirt + "Z",
  "M10 6h4l-1 3 1 7-2 2-2-2 1-7Z",
);
export const Pencil = glyph(
  "M3 21l1-6L17 2l5 5L9 20Zm11-16 5 5M4 15l5 5",
  "M3 21l1-6L17 2l5 5L9 20Z",
);
export const UserRoundPen = glyph(
  "M4 8a5 5 0 1 1 10 0A5 5 0 0 1 4 8Zm-2 13q0-6 8-6m1 7 1-4 7-7 3 3-7 7Z",
  undefined,
  "M11 22l1-4 7-7 3 3-7 7Z",
);
export const Save = glyph("M3 3h14l4 4v14H3Zm4 0v7h9V3M7 21v-7h10v7", "M7 3h9v7H7Z");
export const LogOut = glyph("M11 3H4v18h7m-1-9h12m-5-5 5 5-5 5");
export const Trash2 = glyph("M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15m-9 5v5m4-5v5", "M5 6h14l-1 15H6Z");
export const Stamp = glyph("M4 21h16M9 13V9a4 4 0 1 1 6 0v4q6 0 6 5H3q0-5 6-5Z", "M4 15h16v3H4Z");
export const BadgeCheck = glyph(
  "M12 2l4 2 4 1v5l2 3-3 3-1 4-4 1-3 1-3-3-4-1v-4l-2-4 3-3 1-3 4-1ZM8 12l3 3 5-6",
  circle,
);
export const School = glyph(
  "M2 21V9h5l5-5 5 5h5v12ZM7 9v12m10-12v12m-7 0v-6h4v6M12 10v1",
  "M2 9h5v12H2ZM17 9h5v12h-5Z",
  star,
);
export const Monitor = glyph(
  "M3 4h18v13H3ZM12 17v3m-5 1h10M9 8l-3 2 3 2m6-4 3 2-3 2",
  "M3 4h18v13H3Z",
);
export const HandCoins = glyph(
  "M2 13h4v8H2Zm4 1q3-3 10 0l-1 2h-5m6-2 4-2q4 0 0 4l-6 4H6m5-14a4 4 0 1 0 8 0 4 4 0 1 0-8 0Z",
  undefined,
  "M11 6a4 4 0 1 0 8 0 4 4 0 1 0-8 0Z",
);

const gate = glyph(
  "M3 21V7l9-4 9 4v14h-4V10H7v11ZM7 14h10M2 7h20",
  "M3 10h4v11H3Zm14 0h4v11h-4Z",
  "M5 7l7-4 7 4Z",
);
const cap = glyph(
  "m2 9 10-5 10 5-10 5Zm4 3v5q6 5 12 0v-5m4-3v7",
  "M6 11v6q6 5 12 0v-6Z",
  "M2 9l10-5 10 5-10 5Z",
);
const clinic = glyph("M8 3h8v5h5v8h-5v5H8v-5H3V8h5Z", "M8 3h8v5h5v8h-5v5H8v-5H3V8h5Z");
const meal = glyph("M3 3v6q4 5 8 0V3M7 3v18m12 0V3q-6 3-4 11h4");
const kitchen = glyph(
  "M6 14C0 13 1 5 7 6q5-8 10 0 7-1 2 8h-1v7H6Zm0 3h12m-8-6v2m4-2v2",
  "M6 17h12v4H6Z",
);
const garage = glyph(
  "M3 18v-6l3-7h12l3 7v6ZM3 12h18M6 15h1m10 0h1M5 18v2m14-2v2",
  "M6 5h12l3 7H3Z",
);
const records = glyph("M8 5H4v16h16V5h-4M8 3h8v4H8ZM8 12h8m-8 4h5", undefined, "M8 3h8v4H8Z");
const box = glyph(
  "M2 7l10-4 10 4v11l-10 4-10-4Zm0 0 10 4 10-4m-10 4v11M7 5l10 4v5",
  "M2 7l10 4v11L2 18Z",
);
const drafting = glyph("M3 21 21 3v18Zm10-4 4-4v4ZM3 4l4 4m-3-5 4 4", "M3 21 21 3v18Z");
const office = glyph(
  "M2 9l10-6 10 6ZM5 12v6m5-6v6m4-6v6m5-6v6M2 21h20",
  undefined,
  "M2 9l10-6 10 6Z",
);
const exit = glyph("M3 20V4h11v4M3 4l7 3v15l-7-2m11-7h8m-4-4 4 4-4 4", "M3 4l7 3v15l-7-2Z");
const places: Record<string, typeof School> = {
  entrance: gate,
  exit,
  "student-west": cap,
  "student-east": cap,
  registrar: records,
  "lab-1": Monitor,
  "lab-2": Monitor,
  "lab-3": Monitor,
  hrd: UsersRound,
  cashier: HandCoins,
  finance: HandCoins,
  guidance: Users,
  supply: box,
  office,
  conference: UsersRound,
  stock: box,
  library: BookOpen,
  clinic,
  sac: Flag,
  canteen: meal,
  hm: kitchen,
  bsc: cap,
  garage,
  cot03: drafting,
  "dd-tech": drafting,
  housekeeping: Sparkles,
  electrical: Zap,
  faculty: School,
  kitchen,
  hot: kitchen,
  cot21: Zap,
  cot22: Zap,
  auto: garage,
};
export function PlaceIcon({ id, ...props }: Props & { id: string }) {
  const Icon = places[id] ?? MapPin;
  return <Icon {...props} />;
}
