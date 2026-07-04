import { DAY_END, DAY_START, SLOT_MINUTES } from "../store/scheduling";

/** Height of one 30-minute slot in the timeline, in px. */
export const SLOT_HEIGHT = 52;

export const SLOT_COUNT = (DAY_END - DAY_START) / SLOT_MINUTES;

/** Left gutter reserved for hour labels. */
export const GUTTER_WIDTH = 56;

export function slotToMinutes(slotIndex: number): number {
  return DAY_START + slotIndex * SLOT_MINUTES;
}

export function minutesToOffset(minutes: number): number {
  return ((minutes - DAY_START) / SLOT_MINUTES) * SLOT_HEIGHT;
}
