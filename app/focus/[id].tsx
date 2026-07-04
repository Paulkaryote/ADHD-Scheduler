import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeInDown, FadeOutUp } from "react-native-reanimated";

import { Confetti } from "../../src/components/Confetti";
import { CountdownRing } from "../../src/components/CountdownRing";
import { SpringyPressable } from "../../src/components/SpringyPressable";
import { pointsFor, useTaskStore } from "../../src/store/useTaskStore";
import { CATEGORY_COLORS, PALETTE } from "../../src/theme/colors";
import { celebrateHaptics } from "../../src/utils/celebrate";

function msUntilEndOf(scheduledAt: number, durationMinutes: number): {
  endMs: number;
  totalMs: number;
} {
  const now = new Date();
  const startOfDay = new Date(now);
  startOfDay.setHours(0, 0, 0, 0);
  const totalMs = durationMinutes * 60_000;
  const blockStartMs = startOfDay.getTime() + scheduledAt * 60_000;
  // Entering a future block early means "I'm starting this now" — the timer
  // runs the full duration from this moment.
  const endMs =
    now.getTime() < blockStartMs
      ? now.getTime() + totalMs
      : blockStartMs + totalMs;
  return { endMs, totalMs };
}

function formatRemaining(ms: number): string {
  const totalSeconds = Math.max(Math.ceil(ms / 1000), 0);
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function FocusScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const task = useTaskStore((s) => s.tasks.find((t) => t.id === id));
  const completeTask = useTaskStore((s) => s.completeTask);

  // Freeze the session window at mount so the ring is stable.
  const session = useMemo(() => {
    if (!task || task.scheduledAt === null) return null;
    return msUntilEndOf(task.scheduledAt, task.durationMinutes);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [celebrating, setCelebrating] = useState(false);
  const backTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => {
      clearInterval(t);
      if (backTimer.current) clearTimeout(backTimer.current);
    };
  }, []);

  if (!task || !session) {
    // Task was deleted or never scheduled; ease back out.
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-paper">
        <Pressable onPress={() => router.back()} className="p-4">
          <Text className="text-muted">Back to today</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const colors = CATEGORY_COLORS[task.color];
  const remainingMs = session.endMs - nowMs;
  const overrun = remainingMs <= 0;
  const progress = Math.min(Math.max(remainingMs / session.totalMs, 0), 1);

  const done = () => {
    if (celebrating) return;
    setCelebrating(true);
    completeTask(task.id);
    celebrateHaptics();
    // linger long enough to enjoy the confetti, then pop back
    backTimer.current = setTimeout(() => router.back(), 1200);
  };

  return (
    <SafeAreaView className="flex-1 bg-paper">
      <View className="flex-1 items-center justify-between px-8 pb-8 pt-4">
        {/* quiet exit — leaving focus mode is always allowed, never punished */}
        <Pressable
          onPress={() => router.back()}
          hitSlop={12}
          className="self-start rounded-full px-3 py-2"
        >
          <Text className="text-base text-muted">↓ later</Text>
        </Pressable>

        <View className="items-center">
          <Text className="mb-1 text-sm font-semibold uppercase tracking-widest text-muted">
            Now
          </Text>
          <Text
            className="mb-10 text-center text-3xl font-bold leading-snug text-ink"
            numberOfLines={3}
          >
            {task.title}
          </Text>

          <CountdownRing
            size={260}
            strokeWidth={18}
            progress={progress}
            remainingMs={Math.max(remainingMs, 0)}
            color={overrun ? PALETTE.muted : colors.edge}
            trackColor={PALETTE.line}
          >
            {overrun ? (
              <View className="items-center px-6">
                <Text className="text-4xl font-bold text-ink">
                  +{formatRemaining(-remainingMs)}
                </Text>
                <Text className="mt-2 text-center text-sm text-muted">
                  Taking longer is fine.{"\n"}Finish when you're ready.
                </Text>
              </View>
            ) : (
              <View className="items-center">
                <Text className="text-5xl font-bold tabular-nums text-ink">
                  {formatRemaining(remainingMs)}
                </Text>
                <Text className="mt-1 text-sm text-muted">left</Text>
              </View>
            )}
          </CountdownRing>
        </View>

        <View className="w-full items-center">
          {celebrating && (
            <Animated.View
              entering={FadeInDown.springify()}
              exiting={FadeOutUp}
              className="mb-3 rounded-full bg-accentSoft px-4 py-1.5"
            >
              <Text className="text-lg font-bold text-accent">
                +{pointsFor(task)} ★
              </Text>
            </Animated.View>
          )}
          <SpringyPressable
            onPress={done}
            disabled={celebrating}
            pressedScale={0.97}
            className="w-full items-center rounded-3xl py-7"
            style={{
              backgroundColor: PALETTE.done,
              shadowColor: PALETTE.done,
              shadowOpacity: 0.4,
              shadowRadius: 16,
              shadowOffset: { width: 0, height: 8 },
              elevation: 6,
            }}
          >
            <Text className="text-2xl font-bold text-white">
              {celebrating ? "Nice! ✨" : "Done ✓"}
            </Text>
          </SpringyPressable>
        </View>
      </View>
      {celebrating && <Confetti />}
    </SafeAreaView>
  );
}
