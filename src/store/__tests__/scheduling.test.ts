import {
  DAY_END,
  DAY_START,
  findNextFreeSlot,
  formatMinutes,
  isOverdue,
  nextSlotAfter,
  reshuffle,
  shiftForward,
  snapToSlot,
  type ScheduledBlock,
} from "../scheduling";

const block = (
  id: string,
  scheduledAt: number,
  durationMinutes = 30,
): ScheduledBlock => ({ id, scheduledAt, durationMinutes });

describe("slot math", () => {
  it("snaps down to the containing slot", () => {
    expect(snapToSlot(9 * 60 + 29)).toBe(9 * 60);
    expect(snapToSlot(9 * 60 + 30)).toBe(9 * 60 + 30);
  });

  it("rounds up to the next slot boundary", () => {
    expect(nextSlotAfter(9 * 60 + 1)).toBe(9 * 60 + 30);
    expect(nextSlotAfter(9 * 60)).toBe(9 * 60);
  });

  it("formats minutes as friendly 12h times", () => {
    expect(formatMinutes(6 * 60)).toBe("6:00 AM");
    expect(formatMinutes(13 * 60 + 30)).toBe("1:30 PM");
    expect(formatMinutes(0)).toBe("12:00 AM");
  });
});

describe("isOverdue", () => {
  it("is overdue only after the block fully ends", () => {
    const b = block("a", 600, 30);
    expect(isOverdue(b, 599)).toBe(false); // not started
    expect(isOverdue(b, 615)).toBe(false); // in progress
    expect(isOverdue(b, 630)).toBe(true); // just ended
  });
});

describe("findNextFreeSlot", () => {
  it("returns the first aligned slot after `from`", () => {
    expect(findNextFreeSlot([], 610, 30)).toBe(630);
  });

  it("never schedules before the visible day starts", () => {
    expect(findNextFreeSlot([], 0, 30)).toBe(DAY_START);
  });

  it("skips over occupied blocks", () => {
    const occupied = [block("a", 630, 60)];
    expect(findNextFreeSlot(occupied, 610, 30)).toBe(690);
  });

  it("fits a task between two blocks when there is room", () => {
    const occupied = [block("a", 630, 30), block("b", 720, 30)];
    expect(findNextFreeSlot(occupied, 610, 30)).toBe(660);
  });

  it("returns null when the day is full", () => {
    expect(findNextFreeSlot([], DAY_END - 20, 30)).toBeNull();
  });
});

describe("reshuffle", () => {
  it("moves overdue tasks to the next free slots, preserving order", () => {
    const now = 12 * 60;
    const scheduled = [
      block("late-2", 10 * 60, 30),
      block("late-1", 9 * 60, 30),
      block("future", 13 * 60, 60),
    ];
    const { moved, toInbox } = reshuffle(scheduled, now);
    expect(toInbox).toEqual([]);
    expect(moved).toEqual([
      { id: "late-1", scheduledAt: 12 * 60 },
      { id: "late-2", scheduledAt: 12 * 60 + 30 },
    ]);
  });

  it("does not collide with upcoming tasks", () => {
    const now = 12 * 60;
    const scheduled = [
      block("late", 9 * 60, 60),
      block("future", 12 * 60, 30),
    ];
    const { moved } = reshuffle(scheduled, now);
    expect(moved).toEqual([{ id: "late", scheduledAt: 12 * 60 + 30 }]);
  });

  it("sends tasks that no longer fit today back to the inbox", () => {
    const now = DAY_END - 30;
    const scheduled = [
      block("late-big", 9 * 60, 120), // 2h task, only 30min left today
    ];
    const { moved, toInbox } = reshuffle(scheduled, now);
    expect(moved).toEqual([]);
    expect(toInbox).toEqual(["late-big"]);
  });

  it("leaves in-progress and future tasks untouched", () => {
    const now = 10 * 60 + 15;
    const scheduled = [block("current", 10 * 60, 30), block("soon", 11 * 60, 30)];
    const { moved, toInbox } = reshuffle(scheduled, now);
    expect(moved).toEqual([]);
    expect(toInbox).toEqual([]);
  });
});

describe("shiftForward", () => {
  it("shifts remaining (not fully past) blocks by 30 minutes", () => {
    const now = 10 * 60 + 15;
    const scheduled = [
      block("past", 9 * 60, 30), // ended, stays put
      block("current", 10 * 60, 30), // in progress, shifts
      block("future", 11 * 60, 30),
    ];
    expect(shiftForward(scheduled, now)).toEqual([
      { id: "current", scheduledAt: 10 * 60 + 30 },
      { id: "future", scheduledAt: 11 * 60 + 30 },
    ]);
  });

  it("clamps shifted blocks inside the day", () => {
    const now = 20 * 60;
    const scheduled = [block("late-night", DAY_END - 30, 30)];
    expect(shiftForward(scheduled, now)).toEqual([
      { id: "late-night", scheduledAt: DAY_END - 30 },
    ]);
  });
});
