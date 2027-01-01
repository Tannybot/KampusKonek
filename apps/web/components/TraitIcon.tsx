// Small enamel illustrations for the six personality choices.
const traits = [
  <g key="compass" transform="rotate(14 24 24)">
    <circle cx="24" cy="6" r="4" fill="#ffc140" />
    <circle cx="24" cy="26" r="18.5" fill="#ffb337" />
    <circle cx="24" cy="25" r="15" fill="#32c3b5" />
    <path d="M10 25a14 14 0 0 1 26-7L12 32Z" fill="#83eadb" stroke="none" />
    <path d="M24 12v3m0 20v3M11 25h3m20 0h3" />
    <path d="m31 14-2.5 14L17 36l2.5-14Z" fill="white" />
    <path d="m31 14-2.5 14-9-6Z" fill="#ff604b" />
    <circle cx="24" cy="25" r="2" fill="white" />
  </g>,
  <g key="chat">
    <path d="M21 31c0 7 7 11 15 10l6 3-1-6c7-7 4-18-8-19" fill="#ffb732" />
    <path d="M28 32h.1M34 32h.1M40 32h.1" strokeWidth="3" />
    <path d="M5 20C5 1 37 0 37 20c0 10-10 15-21 13L7 38l2-9q-4-3-4-9Z" fill="#ff7661" />
    <path d="M10 16q2-5 9-6" stroke="#ffcab0" strokeWidth="3" />
    <path d="M15 19v1m12-1v1m-10 4q4 6 8 0" strokeWidth="2.6" />
  </g>,
  <g key="paint">
    <path d="M4 27C4 8 27 0 39 17c8 12-2 23-11 18-5-3-8 0-6 5C23 47 4 43 4 27Z" fill="#b490f9" />
    <path d="M6 27C7 10 24 5 35 16 17 11 7 33 14 39q-8-5-8-12Z" fill="#e5d7ff" stroke="none" />
    <circle cx="12" cy="29" r="3" fill="#61ebdd" />
    <circle cx="16" cy="19" r="3" fill="#ff7166" />
    <circle cx="25" cy="15" r="3" fill="#ffdb57" />
    <path d="m26 23 13-18q5-4 5 2L30 27Z" fill="#ffbb32" />
    <path d="m26 23 3-5 5 4-4 5" fill="#fff" />
    <path d="M17 31c6-2 3-10 10-9 9 3 0 13-10 9Z" fill="#28c8bf" />
  </g>,
  <g key="bolt">
    <path d="M10 8v8M6 12h8m24 18v10m-5-5h10" stroke="#f29517" strokeWidth="3" />
    <path d="M25 4h12L27 19h11L13 45l6-17H8Z" fill="#ffae17" />
    <path d="M26 6h7L22 21h10L17 38l5-12H12Z" fill="#ffe55a" stroke="none" />
    <path d="m25 11-7 10" stroke="#fff9c6" strokeWidth="3" />
  </g>,
  <g key="book" transform="rotate(-7 24 24)">
    <path d="M4 13q10-3 20 2 10-5 20-2v28q-10-3-20 0-10-3-20 0Z" fill="#479eea" />
    <path d="M7 9q9-3 17 3 8-6 17-3v26q-8-3-17 3-9-6-17-3Z" fill="#fff9e2" />
    <path d="M24 12v26m-12-21 7 1m-7 5 7 1m10 4 7-2" />
    <path d="M29 10v13l4-4 3 2V8Z" fill="#ff8566" />
  </g>,
  <g key="leaves">
    <path d="M23 33C8 34 5 20 5 10c11 7 24 3 18 23Z" fill="#9edb51" />
    <path d="M13 21q8 7 10 16" />
    <path d="M21 34C16 13 33 13 42 5c2 15-1 36-21 29Z" fill="#39c989" />
    <path d="M23 31Q20 21 38 11Z" fill="#94f0a0" stroke="none" />
    <path d="M35 18Q20 33 19 43m5-14 9-2" />
    <path d="M19 5v6m-3-3h6" stroke="#f3b022" strokeWidth="3" />
  </g>,
];

export function TraitIcon({ index }: { index: number }) {
  return (
    <svg
      viewBox="0 0 48 48"
      aria-hidden="true"
      stroke="#173e44"
      strokeWidth="2"
      strokeLinejoin="round"
      strokeLinecap="round"
      fill="none"
      className="trait-art"
    >
      {traits[index]}
    </svg>
  );
}
