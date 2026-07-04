import { useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { GestureDetector } from "react-native-gesture-handler";
import * as Haptics from "expo-haptics";

import { useTaskStore, type Task } from "../store/useTaskStore";
import { formatMinutes, isOverdue } from "../store/scheduling";
import { CATEGORY_COLORS } from "../theme/colors";
import { GUTTER_WIDTH, minutesToOffset, SLOT_HEIGHT } from "../theme/layout";
import { useCrossDrag, useDragContext } from "./DragContext";

const DURATION_CYCLE = [30, 60, 90];

export function TaskBlock({ task, now }: { task: Task; now: number }) {
  const router = useRouter();
  const dropTask = useTaskStore((s) => s.dropTask);
  const unscheduleTask = useTaskStore((s) => s.unscheduleTask);
  const setDuration = useTaskStore((s) => s.setDuration);
  const { draggingTask } = useDragContext();

  const gesture = useCrossDrag(task, {
    onDropSlot: (minutes) => {
      dropTask(task.id, minutes);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    },
    // Dragging a block off the timeline sends it back to the Brain Dump —
    // a physical "not now" with zero ceremony.
    onDropOutside: () => {
      unscheduleTask(task.id);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    },
  });

  if (task.scheduledAt === null) return null;

  const colors = CATEGORY_COLORS[task.color];
  const height = (task.durationMinutes / 30) * SLOT_HEIGHT - 4;
  const isDone = task.status === "done";
  const isDragging = draggingTask?.id === task.id;
  // Slipped past? The block just goes a little quiet — never red, never loud.
  const slipped =
    !isDone &&
    isOverdue(
      {
        id: task.id,
        scheduledAt: task.scheduledAt,
        durationMinutes: task.durationMinutes,
      },
      now,
    );

  const cycleDuration = () => {
    const next =
      DURATION_CYCLE[
        (DURATION_CYCLE.indexOf(task.durationMinutes) + 1) %
          DURATION_CYCLE.length
      ];
    setDuration(task.id, next);
    Haptics.selectionAsync().catch(() => {});
  };

  const block = (
    <Pressable
      onPress={() => {
        if (!isDone) router.push(`/focus/${task.id}`);
      }}
      className="flex-1 rounded-2xl px-3 py-2"
      style={{
        backgroundColor: colors.fill,
        borderWidth: 1.5,
        borderColor: slipped ? "#DDD9E2" : colors.edge,
        opacity: isDone ? 0.55 : isDragging ? 0.35 : slipped ? 0.65 : 1,
      }}
    >
      <View className="flex-row items-center justify-between">
        <Text
          className="flex-1 text-sm font-semibold"
          style={{
            color: colors.text,
            textDecorationLine: isDone ? "line-through" : "none",
          }}
          numberOfLines={height > 60 ? 2 : 1}
        >
          {isDone ? "✓ " : ""}
          {task.title}
        </Text>
        {slipped && (
          <Text className="ml-1 text-xs" style={{ color: colors.text }}>
            ⟳
          </Text>
        )}
        {!isDone && (
          <Pressable
            onPress={cycleDuration}
            hitSlop={6}
            className="ml-2 rounded-full px-2 py-0.5"
            style={{ backgroundColor: "#ffffff99" }}
          >
            <Text className="text-[11px] font-bold" style={{ color: colors.text }}>
              {task.durationMinutes}m
            </Text>
          </Pressable>
        )}
      </View>
      {height > 46 && (
        <Text className="mt-0.5 text-[11px]" style={{ color: colors.text }}>
          {formatMinutes(task.scheduledAt)}
        </Text>
      )}
    </Pressable>
  );

  return (
    <View
      className="absolute"
      style={{
        top: minutesToOffset(task.scheduledAt) + 2,
        left: GUTTER_WIDTH + 4,
        right: 12,
        height,
      }}
    >
      {isDone ? block : <GestureDetector gesture={gesture}>{block}</GestureDetector>}
    </View>
  );
}
