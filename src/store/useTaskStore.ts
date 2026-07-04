import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { CATEGORY_ORDER, type CategoryColor } from "../theme/colors";
import {
  DAY_START,
  findNextFreeSlot,
  isOverdue,
  minutesNow,
  reshuffle,
  shiftForward,
  type ScheduledBlock,
} from "./scheduling";

export type TaskStatus = "inbox" | "scheduled" | "done";

export interface Task {
  id: string;
  title: string;
  durationMinutes: number;
  color: CategoryColor;
  status: TaskStatus;
  /** Minutes from midnight; null while the task lives in the Brain Dump. */
  scheduledAt: number | null;
  completedAt?: number;
}

export const POINTS_BASE = 10;

/** Completing a task always adds points; nothing ever subtracts them. */
export function pointsFor(task: Pick<Task, "durationMinutes">): number {
  return POINTS_BASE + Math.floor(task.durationMinutes / 10);
}

function makeId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function scheduledBlocks(tasks: Task[]): ScheduledBlock[] {
  return tasks
    .filter((t) => t.status === "scheduled" && t.scheduledAt !== null)
    .map((t) => ({
      id: t.id,
      scheduledAt: t.scheduledAt as number,
      durationMinutes: t.durationMinutes,
    }));
}

export interface TaskStore {
  tasks: Task[];
  points: number;
  /** Rotates through the pastel palette so new tasks get varied colors. */
  colorCursor: number;
  lastReward: { taskId: string; points: number } | null;

  addTasks: (titles: string[]) => void;
  deleteTask: (id: string) => void;
  scheduleTask: (id: string, minutes: number) => void;
  /**
   * Schedule near the requested time, sliding forward to the first free slot
   * if the exact one is taken. Falls back to earlier in the day, and stays in
   * the inbox when the whole day is full.
   */
  dropTask: (id: string, minutes: number) => void;
  unscheduleTask: (id: string) => void;
  setDuration: (id: string, minutes: number) => void;
  cycleColor: (id: string) => void;
  reorderInbox: (ids: string[]) => void;
  completeTask: (id: string) => void;
  reshuffleOverdue: (now?: number) => void;
  oopsToBrainDump: (now?: number) => void;
  oopsShiftForward: (now?: number) => void;
  clearDone: () => void;
}

export const useTaskStore = create<TaskStore>()(
  persist(
    (set, get) => ({
      tasks: [],
      points: 0,
      colorCursor: 0,
      lastReward: null,

      addTasks: (titles) => {
        const clean = titles.map((t) => t.trim()).filter(Boolean);
        if (clean.length === 0) return;
        set((state) => {
          const newTasks = clean.map((title, i) => ({
            id: makeId(),
            title,
            durationMinutes: 30,
            color: CATEGORY_ORDER[(state.colorCursor + i) % CATEGORY_ORDER.length],
            status: "inbox" as const,
            scheduledAt: null,
          }));
          return {
            tasks: [...state.tasks, ...newTasks],
            colorCursor: (state.colorCursor + clean.length) % CATEGORY_ORDER.length,
          };
        });
      },

      deleteTask: (id) =>
        set((state) => ({ tasks: state.tasks.filter((t) => t.id !== id) })),

      scheduleTask: (id, minutes) =>
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === id
              ? { ...t, status: "scheduled" as const, scheduledAt: minutes }
              : t,
          ),
        })),

      dropTask: (id, minutes) =>
        set((state) => {
          const task = state.tasks.find((t) => t.id === id);
          if (!task) return state;
          const occupied = scheduledBlocks(state.tasks).filter(
            (b) => b.id !== id,
          );
          const slot =
            findNextFreeSlot(occupied, minutes, task.durationMinutes) ??
            findNextFreeSlot(occupied, DAY_START, task.durationMinutes);
          if (slot === null) return state;
          return {
            tasks: state.tasks.map((t) =>
              t.id === id
                ? { ...t, status: "scheduled" as const, scheduledAt: slot }
                : t,
            ),
          };
        }),

      unscheduleTask: (id) =>
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === id
              ? { ...t, status: "inbox" as const, scheduledAt: null }
              : t,
          ),
        })),

      setDuration: (id, minutes) =>
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === id ? { ...t, durationMinutes: minutes } : t,
          ),
        })),

      cycleColor: (id) =>
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === id
              ? {
                  ...t,
                  color:
                    CATEGORY_ORDER[
                      (CATEGORY_ORDER.indexOf(t.color) + 1) %
                        CATEGORY_ORDER.length
                    ],
                }
              : t,
          ),
        })),

      reorderInbox: (ids) =>
        set((state) => {
          const inbox = new Map(
            state.tasks
              .filter((t) => t.status === "inbox")
              .map((t) => [t.id, t]),
          );
          const ordered = ids
            .map((id) => inbox.get(id))
            .filter((t): t is Task => Boolean(t));
          const rest = state.tasks.filter((t) => t.status !== "inbox");
          return { tasks: [...ordered, ...rest] };
        }),

      completeTask: (id) =>
        set((state) => {
          const task = state.tasks.find((t) => t.id === id);
          if (!task || task.status === "done") return state;
          const reward = pointsFor(task);
          return {
            tasks: state.tasks.map((t) =>
              t.id === id
                ? { ...t, status: "done" as const, completedAt: Date.now() }
                : t,
            ),
            points: state.points + reward,
            lastReward: { taskId: id, points: reward },
          };
        }),

      reshuffleOverdue: (now = minutesNow()) =>
        set((state) => {
          const { moved, toInbox } = reshuffle(scheduledBlocks(state.tasks), now);
          if (moved.length === 0 && toInbox.length === 0) return state;
          const movedMap = new Map(moved.map((m) => [m.id, m.scheduledAt]));
          const inboxSet = new Set(toInbox);
          return {
            tasks: state.tasks.map((t) => {
              if (movedMap.has(t.id))
                return { ...t, scheduledAt: movedMap.get(t.id)! };
              if (inboxSet.has(t.id))
                return { ...t, status: "inbox" as const, scheduledAt: null };
              return t;
            }),
          };
        }),

      oopsToBrainDump: (now = minutesNow()) =>
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.status === "scheduled" &&
            t.scheduledAt !== null &&
            isOverdue(
              {
                id: t.id,
                scheduledAt: t.scheduledAt,
                durationMinutes: t.durationMinutes,
              },
              now,
            )
              ? { ...t, status: "inbox" as const, scheduledAt: null }
              : t,
          ),
        })),

      oopsShiftForward: (now = minutesNow()) =>
        set((state) => {
          const moves = shiftForward(scheduledBlocks(state.tasks), now);
          if (moves.length === 0) return state;
          const map = new Map(moves.map((m) => [m.id, m.scheduledAt]));
          return {
            tasks: state.tasks.map((t) =>
              map.has(t.id) ? { ...t, scheduledAt: map.get(t.id)! } : t,
            ),
          };
        }),

      clearDone: () =>
        set((state) => ({
          tasks: state.tasks.filter((t) => t.status !== "done"),
        })),
    }),
    {
      name: "adhd-scheduler-store",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        tasks: state.tasks,
        points: state.points,
        colorCursor: state.colorCursor,
      }),
    },
  ),
);
