import layout from "@world/layout.json";
import { sitePlan } from "@world/site";

export const site = sitePlan(layout);
export const frontBase = 4.13;
export const frontFloor = 3.55;
export const frontHeight = frontBase + 3 * frontFloor;
export const wingDeck = 7.2;
export const wingEave = 10.42;
export const wingRise = 3.38;
