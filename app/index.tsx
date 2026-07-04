import { Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeIn, FadeOut, LinearTransition } from "react-native-reanimated";
import * as Haptics from "expo-haptics";

import { BrainDump } from "../src/components/BrainDump";
import { DragProvider } from "../src/components/DragContext";
import { DragGhost } from "../src/components/DragGhost";
import { OopsButton } from "../src/components/OopsButton";
import { Timeline } from "../src/components/Timeline";
import { useNowMinutes } from "../src/hooks/useNowMinutes";
import { isOverdue } from "../src/store/scheduling";
import { useTaskStore } from "../src/store/useTaskStore";

export default function TodayScreen() {
  const points = useTaskStore((s) => s.points);
  const tasks = useTaskStore((s) => s.tasks);
  const reshuffleOverdue = useTaskStore((s) => s.reshuffleOverdue);
  const now = useNowMinutes();

  const hasOverdue = tasks.some(
    (t) =>
      t.status === "scheduled" &&
      t.scheduledAt !== null &&
      isOverdue(
        { id: t.id, scheduledAt: t.scheduledAt, durationMinutes: t.durationMinutes },
        now,
      ),
  );

  const reshuffle = () => {
    reshuffleOverdue();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  };

  return (
    <DragProvider>
      <SafeAreaView className="flex-1 bg-paper" edges={["top"]}>
        {/* header */}
        <View className="flex-row items-center justify-between px-4 pb-1 pt-2">
          <View>
            <Text className="text-2xl font-bold text-ink">Today</Text>
            <Text className="text-xs text-muted">One thing at a time.</Text>
          </View>
          <View className="flex-row items-center gap-2">
            {hasOverdue && (
              <Animated.View entering={FadeIn} exiting={FadeOut}>
                <Pressable
                  onPress={reshuffle}
                  className="rounded-full bg-card px-3 py-1.5"
                  style={{ borderWidth: 1.5, borderColor: "#EDEAE4" }}
                >
                  <Text className="text-sm font-semibold text-ink">
                    ⟳ Reshuffle
                  </Text>
                </Pressable>
              </Animated.View>
            )}
            <Animated.View
              layout={LinearTransition.springify()}
              className="rounded-full bg-accentSoft px-3 py-1.5"
            >
              <Text className="text-sm font-bold text-accent">★ {points}</Text>
            </Animated.View>
          </View>
        </View>

        <BrainDump />

        <View className="mx-4 mb-1 mt-3 h-[1px] bg-line" />

        <Timeline />

        <OopsButton />
        <DragGhost />
      </SafeAreaView>
    </DragProvider>
  );
}
