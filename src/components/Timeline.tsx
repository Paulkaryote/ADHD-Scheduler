import { useEffect, useRef } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, {
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  withTiming,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";

import { useNowMinutes } from "../hooks/useNowMinutes";
import { DAY_START } from "../store/scheduling";
import { useTaskStore } from "../store/useTaskStore";
import { PALETTE } from "../theme/colors";
import {
  GUTTER_WIDTH,
  minutesToOffset,
  SLOT_COUNT,
  SLOT_HEIGHT,
  slotToMinutes,
} from "../theme/layout";
import { useDragContext } from "./DragContext";
import { TaskBlock } from "./TaskBlock";

export function Timeline() {
  const tasks = useTaskStore((s) => s.tasks);
  const dropTask = useTaskStore((s) => s.dropTask);
  const { hoverSlot, timelineTop, timelineBottom, scrollY, placingId, setPlacingId } =
    useDragContext();

  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const containerRef = useRef<View>(null);
  const now = useNowMinutes();

  // Drop math in the drag gestures runs on the UI thread and needs the live
  // scroll offset of this timeline.
  const onScroll = useAnimatedScrollHandler({
    onScroll: (e) => {
      scrollY.value = e.contentOffset.y;
    },
  });

  const measure = () => {
    containerRef.current?.measureInWindow((_x, y, _w, h) => {
      timelineTop.value = y;
      timelineBottom.value = y + h;
    });
  };

  // Scroll so "a bit before now" is at the top on first render.
  useEffect(() => {
    const target = Math.max(minutesToOffset(now) - SLOT_HEIGHT * 2, 0);
    const id = setTimeout(() => {
      scrollRef.current?.scrollTo({ y: target, animated: false });
    }, 50);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const highlightStyle = useAnimatedStyle(() => {
    const visible = hoverSlot.value >= 0;
    return {
      opacity: withTiming(visible ? 1 : 0, { duration: 80 }),
      top: hoverSlot.value * SLOT_HEIGHT,
    };
  });

  const scheduled = tasks.filter(
    (t) => t.scheduledAt !== null && (t.status === "scheduled" || t.status === "done"),
  );

  const nowOffset = minutesToOffset(now);
  const nowVisible = now >= DAY_START && nowOffset <= SLOT_COUNT * SLOT_HEIGHT;

  return (
    <View ref={containerRef} className="flex-1" onLayout={measure} collapsable={false}>
      <Animated.ScrollView
        ref={scrollRef}
        className="flex-1"
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={onScroll}
      >
        <View style={{ height: SLOT_COUNT * SLOT_HEIGHT, paddingBottom: 24 }}>
          {/* slot grid */}
          {Array.from({ length: SLOT_COUNT }, (_, i) => {
            const minutes = slotToMinutes(i);
            const isHour = minutes % 60 === 0;
            return (
              <Pressable
                key={i}
                onPress={() => {
                  if (placingId) {
                    dropTask(placingId, minutes);
                    setPlacingId(null);
                    Haptics.impactAsync(
                      Haptics.ImpactFeedbackStyle.Medium,
                    ).catch(() => {});
                  }
                }}
                className="absolute left-0 right-0 flex-row"
                style={{
                  top: i * SLOT_HEIGHT,
                  height: SLOT_HEIGHT,
                  borderTopWidth: 1,
                  borderTopColor: isHour ? "#E5E1D8" : "#F1EEE7",
                }}
              >
                {isHour && (
                  <Text
                    className="pl-3 pt-1 text-[11px] font-medium text-muted"
                    style={{ width: GUTTER_WIDTH }}
                  >
                    {formatHour(minutes)}
                  </Text>
                )}
                {placingId && (
                  <View
                    className="my-1 flex-1 rounded-xl"
                    style={{
                      marginLeft: minutes % 60 === 0 ? 4 : GUTTER_WIDTH + 4,
                      marginRight: 12,
                      borderWidth: 1,
                      borderStyle: "dashed",
                      borderColor: PALETTE.accent + "55",
                    }}
                  />
                )}
              </Pressable>
            );
          })}

          {/* drop-target highlight while dragging */}
          <Animated.View
            pointerEvents="none"
            className="absolute rounded-xl"
            style={[
              {
                left: GUTTER_WIDTH + 2,
                right: 10,
                height: SLOT_HEIGHT - 2,
                backgroundColor: PALETTE.accentSoft,
                borderWidth: 1.5,
                borderColor: PALETTE.accent,
              },
              highlightStyle,
            ]}
          />

          {/* current-time indicator */}
          {nowVisible && (
            <View
              pointerEvents="none"
              className="absolute left-0 right-0 flex-row items-center"
              style={{ top: nowOffset - 5 }}
            >
              <View
                className="ml-2 rounded-full px-1.5 py-0.5"
                style={{ backgroundColor: PALETTE.accent }}
              >
                <Text className="text-[9px] font-bold text-white">NOW</Text>
              </View>
              <View
                className="mr-3 h-[2px] flex-1 rounded-full"
                style={{ backgroundColor: PALETTE.accent }}
              />
            </View>
          )}

          {/* scheduled blocks */}
          {scheduled.map((t) => (
            <TaskBlock key={t.id} task={t} now={now} />
          ))}

          {/* gentle empty state near the current time */}
          {scheduled.length === 0 && nowVisible && (
            <View
              pointerEvents="none"
              className="absolute items-center"
              style={{ top: nowOffset + 28, left: GUTTER_WIDTH, right: 12 }}
            >
              <Text className="text-center text-sm leading-5 text-muted">
                Your day is a blank canvas.{"\n"}Drag a thought down here when
                you're ready.
              </Text>
            </View>
          )}
        </View>
      </Animated.ScrollView>
    </View>
  );
}

function formatHour(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12} ${suffix}`;
}
