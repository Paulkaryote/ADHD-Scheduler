import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { Gesture } from "react-native-gesture-handler";
import {
  runOnJS,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";

import type { Task } from "../store/useTaskStore";
import { SLOT_COUNT, SLOT_HEIGHT, slotToMinutes } from "../theme/layout";

interface DragContextValue {
  ghostX: SharedValue<number>;
  ghostY: SharedValue<number>;
  ghostShown: SharedValue<number>;
  /** Slot index the finger currently hovers, -1 when outside the timeline. */
  hoverSlot: SharedValue<number>;
  /** Timeline geometry in window coordinates, set by <Timeline/>. */
  timelineTop: SharedValue<number>;
  timelineBottom: SharedValue<number>;
  scrollY: SharedValue<number>;
  /** Task currently being dragged (drives the ghost's content). */
  draggingTask: Task | null;
  setDraggingTask: (task: Task | null) => void;
  /** Tap-to-place fallback: task waiting for a slot tap. */
  placingId: string | null;
  setPlacingId: (id: string | null) => void;
}

const DragContext = createContext<DragContextValue | null>(null);

export function DragProvider({ children }: { children: ReactNode }) {
  const ghostX = useSharedValue(0);
  const ghostY = useSharedValue(0);
  const ghostShown = useSharedValue(0);
  const hoverSlot = useSharedValue(-1);
  const timelineTop = useSharedValue(0);
  const timelineBottom = useSharedValue(0);
  const scrollY = useSharedValue(0);
  const [draggingTask, setDraggingTask] = useState<Task | null>(null);
  const [placingId, setPlacingId] = useState<string | null>(null);

  const value = useMemo(
    () => ({
      ghostX,
      ghostY,
      ghostShown,
      hoverSlot,
      timelineTop,
      timelineBottom,
      scrollY,
      draggingTask,
      setDraggingTask,
      placingId,
      setPlacingId,
    }),
    // Shared values are stable references; only React state changes matter here.
    [draggingTask, placingId], // eslint-disable-line react-hooks/exhaustive-deps
  );

  return <DragContext.Provider value={value}>{children}</DragContext.Provider>;
}

export function useDragContext(): DragContextValue {
  const ctx = useContext(DragContext);
  if (!ctx) throw new Error("useDragContext must be used inside DragProvider");
  return ctx;
}

interface CrossDragHandlers {
  /** Finger released over a timeline slot. */
  onDropSlot: (minutes: number) => void;
  /** Finger released anywhere else (e.g. back over the inbox). */
  onDropOutside?: () => void;
}

/**
 * Long-press-then-drag gesture shared by inbox chips and scheduled blocks.
 * Moves the global ghost while the finger travels and reports the slot it
 * lands on.
 */
export function useCrossDrag(task: Task, handlers: CrossDragHandlers) {
  const {
    ghostX,
    ghostY,
    ghostShown,
    hoverSlot,
    timelineTop,
    timelineBottom,
    scrollY,
    setDraggingTask,
  } = useDragContext();

  const startDragJS = useCallback(() => {
    setDraggingTask(task);
    Haptics.selectionAsync().catch(() => {});
  }, [setDraggingTask, task]);

  const clearDragJS = useCallback(() => {
    setDraggingTask(null);
  }, [setDraggingTask]);

  const endDragJS = useCallback(
    (slotIndex: number) => {
      if (slotIndex >= 0 && slotIndex < SLOT_COUNT) {
        handlers.onDropSlot(slotToMinutes(slotIndex));
      } else {
        handlers.onDropOutside?.();
      }
    },
    [setDraggingTask, handlers],
  );

  const gesture = useMemo(
    () =>
      Gesture.Pan()
        .activateAfterLongPress(220)
        .onStart((e) => {
          ghostX.value = e.absoluteX;
          ghostY.value = e.absoluteY;
          ghostShown.value = 1;
          runOnJS(startDragJS)();
        })
        .onUpdate((e) => {
          ghostX.value = e.absoluteX;
          ghostY.value = e.absoluteY;
          if (
            e.absoluteY >= timelineTop.value &&
            e.absoluteY <= timelineBottom.value
          ) {
            const rel = e.absoluteY - timelineTop.value + scrollY.value;
            const slot = Math.floor(rel / SLOT_HEIGHT);
            hoverSlot.value = slot >= 0 && slot < SLOT_COUNT ? slot : -1;
          } else {
            hoverSlot.value = -1;
          }
        })
        .onEnd(() => {
          runOnJS(endDragJS)(hoverSlot.value);
        })
        .onFinalize(() => {
          ghostShown.value = 0;
          hoverSlot.value = -1;
          runOnJS(clearDragJS)();
        }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [startDragJS, endDragJS, clearDragJS],
  );

  return gesture;
}
