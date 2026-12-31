import { useId } from "react";
import type { Mission, progress } from "@/lib/passport";
import { Compass, HandCoins, MapPinned, Monitor, School, UsersRound } from "./Icons";

const artwork = new Map([
  ["freshman", School],
  ["services", HandCoins],
  ["studies", Monitor],
  ["north", Compass],
  ["meet", UsersRound],
]);

// Each arc belongs to a particular stop, including visits made out of order.
export function PassportStamp({
  mission,
  status,
  miniature = false,
}: {
  mission: Mission;
  status: ReturnType<typeof progress>;
  miniature?: boolean;
}) {
  const id = useId();
  const Icon = artwork.get(mission.id) ?? MapPinned;
  const step = 360 / mission.steps.length;
  const gap = Math.min(6, step / 5);
  return (
    <span
      className={"ink-stamp" + (miniature ? " miniature" : "")}
      data-mission={mission.id}
      data-earned={!!status.date}
      aria-hidden="true"
    >
      <svg className="stamp-edge" viewBox="0 0 100 100" fill="none" stroke="currentColor">
        {mission.steps.map((stop, i) => (
          <circle
            key={stop}
            className={status.remaining.includes(stop) ? "empty-arc" : "ink-arc"}
            cx="50"
            cy="50"
            r="46"
            strokeWidth={miniature ? 7 : 5}
            pathLength="360"
            strokeDasharray={`${step - gap} 360`}
            transform={`rotate(${i * step - 90 + gap / 2} 50 50)`}
          />
        ))}
        {!miniature && (
          <>
            <circle cx="50" cy="50" r="40.5" strokeWidth="1.5" />
            <circle cx="50" cy="50" r="26" strokeDasharray="2 2" />
            <defs>
              <path id={id + "-top"} d="M21 50a29 29 0 0 1 58 0" />
              <path id={id + "-base"} d="M13 50a37 37 0 0 0 74 0" />
            </defs>
            <g fill="currentColor" stroke="none" fontSize="10" fontWeight="800" textAnchor="middle">
              <text letterSpacing="3">
                <textPath href={"#" + id + "-top"} startOffset="50%">
                  SNSU
                </textPath>
              </text>
              <text letterSpacing="1">
                <textPath href={"#" + id + "-base"} startOffset="50%">
                  MAIN CAMPUS
                </textPath>
              </text>
              <path
                d="m17 44 1.5 3 3.5.5-2.5 2.5.6 3.5-3.1-1.6-3.1 1.6.6-3.5-2.5-2.5 3.5-.5Z
                       m66 0 1.5 3 3.5.5-2.5 2.5.6 3.5-3.1-1.6-3.1 1.6.6-3.5-2.5-2.5 3.5-.5Z"
              />
            </g>
          </>
        )}
      </svg>
      <Icon />
    </span>
  );
}
