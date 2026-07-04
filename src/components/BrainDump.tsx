import { useCallback, useRef, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import DraggableFlatList, {
  ScaleDecorator,
  type RenderItemParams,
} from "react-native-draggable-flatlist";
import { GestureDetector } from "react-native-gesture-handler";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import * as Haptics from "expo-haptics";

import { useTaskStore, type Task } from "../store/useTaskStore";
import { CATEGORY_COLORS } from "../theme/colors";
import { useCrossDrag, useDragContext } from "./DragContext";

function InboxChip({ item, drag }: RenderItemParams<Task>) {
  const dropTask = useTaskStore((s) => s.dropTask);
  const deleteTask = useTaskStore((s) => s.deleteTask);
  const { placingId, setPlacingId, draggingTask } = useDragContext();

  const gesture = useCrossDrag(item, {
    onDropSlot: (minutes) => {
      dropTask(item.id, minutes);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    },
  });

  const colors = CATEGORY_COLORS[item.color];
  const isPlacing = placingId === item.id;
  const isDragging = draggingTask?.id === item.id;

  return (
    <ScaleDecorator activeScale={1.06}>
      <GestureDetector gesture={gesture}>
        <Pressable
          onPress={() => setPlacingId(isPlacing ? null : item.id)}
          className="mr-2 flex-row items-center rounded-2xl py-2.5 pl-1.5 pr-3"
          style={{
            backgroundColor: colors.fill,
            borderWidth: 1.5,
            borderColor: isPlacing ? colors.text : colors.edge,
            opacity: isDragging ? 0.35 : 1,
          }}
        >
          {/* reorder handle: grabbing here hands the gesture to DraggableFlatList */}
          <Pressable onPressIn={drag} hitSlop={6} className="px-1">
            <Text style={{ color: colors.text, opacity: 0.5, fontSize: 12 }}>
              ⠿
            </Text>
          </Pressable>
          <Text
            className="max-w-[160px] text-sm font-semibold"
            style={{ color: colors.text }}
            numberOfLines={1}
          >
            {item.title}
          </Text>
          <Pressable
            onPress={() => deleteTask(item.id)}
            hitSlop={8}
            className="ml-2 h-5 w-5 items-center justify-center rounded-full"
            style={{ backgroundColor: "#ffffff88" }}
          >
            <Text style={{ color: colors.text, fontSize: 11, lineHeight: 14 }}>
              ✕
            </Text>
          </Pressable>
        </Pressable>
      </GestureDetector>
    </ScaleDecorator>
  );
}

export function BrainDump() {
  const tasks = useTaskStore((s) => s.tasks);
  const addTasks = useTaskStore((s) => s.addTasks);
  const reorderInbox = useTaskStore((s) => s.reorderInbox);
  const { placingId } = useDragContext();
  const [text, setText] = useState("");
  const inputRef = useRef<TextInput>(null);

  const inbox = tasks.filter((t) => t.status === "inbox");

  const submit = useCallback(() => {
    if (!text.trim()) return;
    addTasks(text.split("\n"));
    setText("");
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    // keep the keyboard up for rapid-fire entry
    requestAnimationFrame(() => inputRef.current?.focus());
  }, [text, addTasks]);

  return (
    <View className="px-4 pt-2">
      <Text className="mb-2 text-sm font-semibold uppercase tracking-wider text-muted">
        Brain Dump
      </Text>
      <TextInput
        ref={inputRef}
        value={text}
        onChangeText={setText}
        onSubmitEditing={submit}
        submitBehavior="submit"
        returnKeyType="done"
        placeholder="What's on your mind? Type and hit enter…"
        placeholderTextColor="#B4B1BC"
        className="rounded-2xl bg-card px-4 py-3 text-base text-ink"
        style={{
          borderWidth: 1.5,
          borderColor: "#EDEAE4",
        }}
      />
      {inbox.length > 0 ? (
        <View className="mt-3">
          <DraggableFlatList
            horizontal
            data={inbox}
            keyExtractor={(t) => t.id}
            onDragEnd={({ data }) => reorderInbox(data.map((t) => t.id))}
            renderItem={(params) => <InboxChip {...params} />}
            showsHorizontalScrollIndicator={false}
            containerStyle={{ flexGrow: 0 }}
            activationDistance={12}
          />
          <Animated.View entering={FadeIn} exiting={FadeOut} key={placingId ?? "hint"}>
            <Text className="mt-2 text-xs text-muted">
              {placingId
                ? "Now tap a time slot below — or tap the task again to cancel."
                : "Hold & drag a task onto the timeline, or tap it to place it."}
            </Text>
          </Animated.View>
        </View>
      ) : (
        <Text className="mt-3 text-xs text-muted">
          Everything you jot down lands here — no times, no pressure.
        </Text>
      )}
    </View>
  );
}
