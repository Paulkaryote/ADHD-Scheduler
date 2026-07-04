// Pure scheduling math, kept free of React Native imports so it can be
// unit-tested directly in Node.

export const SLOT_MINUTES = 30;
export const DAY_START = 6 * 60; // 06:00
export const DAY_END = 23 * 60; // 23:00

export interface ScheduledBlock {
  id: string;
  scheduledAt: number; // minutes from midnight
  durationMinutes: number;
}

/** Current time as minutes from midnight. */
export function minutesNow(date: Date = new Date()): number {
  return date.getHours() * 60 + date.getMinutes();
}

/** Snap an arbitrary minute value down to the start of its 30-min slot. */
export function snapToSlot(minutes: number): number {
  return Math.floor(minutes / SLOT_MINUTES) * SLOT_MINUTES;
}

/** Round up to the next slot boundary (used when scheduling "after now"). */
export function nextSlotAfter(minutes: number): number {
  return Math.ceil(minutes / SLOT_MINUTES) * SLOT_MINUTES;
}

/** A block whose end time has already passed. Blocks still in progress are not overdue. */
export function isOverdue(block: ScheduledBlock, now: number): boolean {
  return block.scheduledAt + block.durationMinutes <= now;
}

function overlaps(
  aStart: number,
  aDuration: number,
  bStart: number,
  bDuration: number,
): boolean {
  return aStart < bStart + bDuration && bStart < aStart + aDuration;
}

/**
 * First slot-aligned start time >= `from` where a task of `duration` minutes
 * fits before `dayEnd` without colliding with `occupied`. Returns null when
 * the day has no room left.
 */
export function findNextFreeSlot(
  occupied: ScheduledBlock[],
  from: number,
  duration: number,
  dayEnd: number = DAY_END,
): number | null {
  let start = Math.max(nextSlotAfter(from), DAY_START);
  while (start + duration <= dayEnd) {
    const collision = occupied.find((b) =>
      overlaps(start, duration, b.scheduledAt, b.durationMinutes),
    );
    if (!collision) return start;
    start = nextSlotAfter(collision.scheduledAt + collision.durationMinutes);
  }
  return null;
}

export interface ReshuffleResult {
  /** Tasks that found a new home today. */
  moved: { id: string; scheduledAt: number }[];
  /** Tasks that no longer fit today; they return to the Brain Dump, guilt-free. */
  toInbox: string[];
}

/**
 * Zero-guilt reshuffle: every overdue block is moved to the next free slot
 * after `now`, preserving their original order. Whatever no longer fits
 * today goes back to the Brain Dump instead of being crammed in.
 */
export function reshuffle(
  scheduled: ScheduledBlock[],
  now: number,
): ReshuffleResult {
  const overdue = scheduled
    .filter((b) => isOverdue(b, now))
    .sort((a, b) => a.scheduledAt - b.scheduledAt);
  const occupied = scheduled.filter((b) => !isOverdue(b, now));

  const moved: ReshuffleResult["moved"] = [];
  const toInbox: string[] = [];

  for (const block of overdue) {
    const slot = findNextFreeSlot(occupied, now, block.durationMinutes);
    if (slot === null) {
      toInbox.push(block.id);
    } else {
      moved.push({ id: block.id, scheduledAt: slot });
      occupied.push({ ...block, scheduledAt: slot });
    }
  }
  return { moved, toInbox };
}

/**
 * "Oops" shift: push every block that isn't fully in the past forward by
 * `delta` minutes, keeping blocks inside the visible day.
 */
export function shiftForward(
  scheduled: ScheduledBlock[],
  now: number,
  delta: number = SLOT_MINUTES,
): { id: string; scheduledAt: number }[] {
  return scheduled
    .filter((b) => !isOverdue(b, now))
    .map((b) => ({
      id: b.id,
      scheduledAt: Math.min(b.scheduledAt + delta, DAY_END - b.durationMinutes),
    }));
}

export function formatMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60) % 24;
  const m = minutes % 60;
  const suffix = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${m.toString().padStart(2, "0")} ${suffix}`;
}
