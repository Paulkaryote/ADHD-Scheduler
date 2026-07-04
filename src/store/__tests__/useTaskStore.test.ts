import { DAY_END } from "../scheduling";
import { pointsFor, useTaskStore } from "../useTaskStore";

function reset() {
  useTaskStore.setState({
    tasks: [],
    points: 0,
    colorCursor: 0,
    lastReward: null,
  });
}

const store = () => useTaskStore.getState();

beforeEach(reset);

describe("brain dump", () => {
  it("adds trimmed tasks with 30-min default and cycling pastel colors", () => {
    store().addTasks(["  Water plants  ", "", "Email Sam"]);
    const tasks = store().tasks;
    expect(tasks).toHaveLength(2);
    expect(tasks[0]).toMatchObject({
      title: "Water plants",
      status: "inbox",
      durationMinutes: 30,
      scheduledAt: null,
    });
    expect(tasks[0].color).not.toBe(tasks[1].color);
  });

  it("reorders only inbox tasks", () => {
    store().addTasks(["a", "b", "c"]);
    const [a, b, c] = store().tasks;
    store().scheduleTask(b.id, 600);
    store().reorderInbox([c.id, a.id]);
    const inbox = store().tasks.filter((t) => t.status === "inbox");
    expect(inbox.map((t) => t.title)).toEqual(["c", "a"]);
    expect(store().tasks.find((t) => t.id === b.id)?.status).toBe("scheduled");
  });
});

describe("scheduling", () => {
  it("moves a task between inbox and timeline", () => {
    store().addTasks(["Focus work"]);
    const id = store().tasks[0].id;
    store().scheduleTask(id, 9 * 60);
    expect(store().tasks[0]).toMatchObject({
      status: "scheduled",
      scheduledAt: 9 * 60,
    });
    store().unscheduleTask(id);
    expect(store().tasks[0]).toMatchObject({ status: "inbox", scheduledAt: null });
  });
});

describe("dropTask collision handling", () => {
  it("uses the requested slot when free", () => {
    store().addTasks(["a"]);
    store().dropTask(store().tasks[0].id, 9 * 60);
    expect(store().tasks[0].scheduledAt).toBe(9 * 60);
  });

  it("slides forward to the next free slot when the target is taken", () => {
    store().addTasks(["a", "b"]);
    const [a, b] = store().tasks;
    store().setDuration(a.id, 60);
    store().scheduleTask(a.id, 9 * 60);
    store().dropTask(b.id, 9 * 60);
    expect(store().tasks.find((t) => t.id === b.id)?.scheduledAt).toBe(10 * 60);
  });

  it("moving a block does not collide with itself", () => {
    store().addTasks(["a"]);
    const id = store().tasks[0].id;
    store().scheduleTask(id, 9 * 60);
    store().dropTask(id, 9 * 60 + 30);
    expect(store().tasks[0].scheduledAt).toBe(9 * 60 + 30);
  });
});

describe("gamification", () => {
  it("awards points on completion and never subtracts", () => {
    store().addTasks(["a"]);
    const id = store().tasks[0].id;
    store().setDuration(id, 60);
    store().scheduleTask(id, 600);
    store().completeTask(id);
    expect(store().points).toBe(pointsFor({ durationMinutes: 60 }));
    expect(store().lastReward).toEqual({
      taskId: id,
      points: pointsFor({ durationMinutes: 60 }),
    });

    // completing twice must not double-award
    store().completeTask(id);
    expect(store().points).toBe(pointsFor({ durationMinutes: 60 }));

    // missing/rescheduling tasks never touches points
    store().addTasks(["b"]);
    const b = store().tasks.find((t) => t.title === "b")!;
    store().scheduleTask(b.id, 0);
    store().reshuffleOverdue(23 * 60);
    store().oopsToBrainDump(23 * 60);
    expect(store().points).toBe(pointsFor({ durationMinutes: 60 }));
  });
});

describe("zero-guilt rescheduling", () => {
  it("reshuffles overdue tasks into upcoming free slots", () => {
    store().addTasks(["late", "future"]);
    const [late, future] = store().tasks;
    store().scheduleTask(late.id, 8 * 60);
    store().scheduleTask(future.id, 12 * 60);
    store().reshuffleOverdue(11 * 60);
    expect(store().tasks.find((t) => t.id === late.id)?.scheduledAt).toBe(
      11 * 60,
    );
    expect(store().tasks.find((t) => t.id === future.id)?.scheduledAt).toBe(
      12 * 60,
    );
  });

  it("returns overdue tasks to inbox when the day is full", () => {
    store().addTasks(["late"]);
    const id = store().tasks[0].id;
    store().setDuration(id, 120);
    store().scheduleTask(id, 8 * 60);
    store().reshuffleOverdue(DAY_END - 30);
    expect(store().tasks[0]).toMatchObject({ status: "inbox", scheduledAt: null });
  });

  it("oopsToBrainDump bumps only fully-past tasks to the inbox", () => {
    store().addTasks(["past", "current"]);
    const [past, current] = store().tasks;
    store().scheduleTask(past.id, 9 * 60);
    store().scheduleTask(current.id, 10 * 60);
    store().oopsToBrainDump(10 * 60 + 10);
    expect(store().tasks.find((t) => t.id === past.id)?.status).toBe("inbox");
    expect(store().tasks.find((t) => t.id === current.id)?.status).toBe(
      "scheduled",
    );
  });

  it("oopsShiftForward pushes the remaining schedule by 30 minutes", () => {
    store().addTasks(["current", "future"]);
    const [current, future] = store().tasks;
    store().scheduleTask(current.id, 10 * 60);
    store().scheduleTask(future.id, 11 * 60);
    store().oopsShiftForward(10 * 60 + 10);
    expect(store().tasks.find((t) => t.id === current.id)?.scheduledAt).toBe(
      10 * 60 + 30,
    );
    expect(store().tasks.find((t) => t.id === future.id)?.scheduledAt).toBe(
      11 * 60 + 30,
    );
  });
});
