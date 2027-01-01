// Motion uses seconds. Native button and meter transitions live in globals.css.
export const timing = {
  fade: 0.16,
  exit: 0.12,
  screen: 0.2,
  sheet: { type: "spring", stiffness: 460, damping: 33, mass: 1 },
} as const;
