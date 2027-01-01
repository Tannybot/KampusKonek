import type { Content } from "./content";

export type Mission = Content["missions"][number];
export type Stamps = Record<string, number>;

type Challenge = {
  prompt: string;
  choices: string[];
  answer: string;
  hint: string;
};

const challenges = new Map<string, Challenge>([
  [
    "freshman",
    {
      prompt: "Which office can help you with your Certificate of Registration?",
      choices: ["library", "registrar", "clinic"],
      answer: "registrar",
      hint: "Think of the office that keeps your student records.",
    },
  ],
  [
    "services",
    {
      prompt: "Where would you ask about an official receipt?",
      choices: ["cashier", "guidance", "registrar"],
      answer: "cashier",
      hint: "Look for the office that handles payments, near Finance.",
    },
  ],
  [
    "studies",
    {
      prompt: "Which lab sits in the middle of the computer lab row?",
      choices: ["lab-3", "lab-1", "lab-2"],
      answer: "lab-2",
      hint: "Labs 1 and 3 are at opposite ends of the row.",
    },
  ],
  [
    "north",
    {
      prompt: "Which room is on the left side of the kitchen block?",
      choices: ["hot", "kitchen", "housekeeping"],
      answer: "kitchen",
      hint: "The Hot Kitchen is on the right. Its cooler neighbor is across the dividing wall.",
    },
  ],
  [
    "meet",
    {
      prompt: "Which guide did you meet by the College Library?",
      choices: ["ronie", "cloed", "shane"],
      answer: "shane",
      hint: "Ronie welcomes you at the entrance. Cloed is by the Canteen.",
    },
  ],
]);

// A changed route gets a fresh challenge. Renaming a mission preserves its stamp.
export const stampKey = (mission: Mission) => JSON.stringify([mission.id, ...mission.steps]);
export function progress(mission: Mission, visited: string[], stamps: Stamps) {
  const remaining = mission.steps.filter((id) => !visited.includes(id));
  const date = remaining.length ? undefined : stamps[stampKey(mission)];
  return { remaining, next: remaining[0], count: mission.steps.length - remaining.length, date };
}

export function challengeFor(mission: Mission, content: Content): Challenge {
  const quiz = challenges.get(mission.id);
  if (quiz && quiz.choices.every((id) => mission.steps.includes(id))) return quiz;
  // The editor also supports custom missions, including single-stop ones.
  const answer = mission.steps[0];
  const choices = [...new Set([...mission.steps.slice(1), ...content.places.map((p) => p.id)])]
    .filter((id) => id !== answer)
    .slice(0, 2);
  choices.splice(mission.steps.length % 3, 0, answer);
  return {
    prompt: "Which stop comes first on this mission’s list?",
    choices,
    answer,
    hint: "Open Review stops and look for the first check-in.",
  };
}

export function tryStamp(
  mission: Mission,
  answer: string,
  content: Content,
  visited: string[],
  stamps: Stamps,
) {
  const status = progress(mission, visited, stamps);
  if (status.next || status.date || answer !== challengeFor(mission, content).answer) return stamps;
  return { ...stamps, [stampKey(mission)]: Date.now() };
}

export function collection(content: Content, visited: string[], stamps: Stamps) {
  const pages = content.missions.map((mission) => ({
    mission,
    ...progress(mission, visited, stamps),
  }));
  const earned = pages.filter((page) => page.date).length;
  return { pages, earned, ready: pages.some((page) => !page.next && !page.date) };
}
