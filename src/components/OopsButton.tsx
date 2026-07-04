import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, { FadeIn, FadeInDown, FadeOut } from "react-native-reanimated";
import * as Haptics from "expo-haptics";

import { useTaskStore } from "../store/useTaskStore";
import { PALETTE } from "../theme/colors";
import { SpringyPressable } from "./SpringyPressable";

/**
 * The zero-guilt escape hatch. One tap, two gentle ways to catch up —
 * nothing is ever marked "missed".
 */
export function OopsButton() {
  const [open, setOpen] = useState(false);
  const oopsToBrainDump = useTaskStore((s) => s.oopsToBrainDump);
  const oopsShiftForward = useTaskStore((s) => s.oopsShiftForward);

  const act = (fn: () => void) => {
    fn();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {},
    );
    setOpen(false);
  };

  return (
    <>
      {open && (
        <Animated.View
          entering={FadeIn.duration(150)}
          exiting={FadeOut.duration(150)}
          className="absolute inset-0"
          style={{ backgroundColor: "#2D2A3255" }}
        >
          <Pressable className="flex-1" onPress={() => setOpen(false)} />
        </Animated.View>
      )}

      {open && (
        <Animated.View
          entering={FadeInDown.springify().damping(18)}
          exiting={FadeOut.duration(120)}
          className="absolute bottom-28 left-4 right-4 rounded-3xl bg-card p-4"
          style={{ elevation: 12, shadowColor: "#000", shadowOpacity: 0.2, shadowRadius: 20, shadowOffset: { width: 0, height: 10 } }}
        >
          <Text className="mb-1 text-lg font-bold text-ink">
            Plans changed? No problem.
          </Text>
          <Text className="mb-4 text-sm text-muted">
            Life happens — pick whichever feels lighter.
          </Text>

          <SpringyPressable
            onPress={() => act(oopsToBrainDump)}
            className="mb-2 rounded-2xl bg-accentSoft px-4 py-4"
          >
            <Text className="text-base font-semibold text-accent">
              🧺 Sweep past tasks back to Brain Dump
            </Text>
            <Text className="mt-0.5 text-xs text-muted">
              They'll wait patiently — reschedule whenever.
            </Text>
          </SpringyPressable>

          <SpringyPressable
            onPress={() => act(oopsShiftForward)}
            className="rounded-2xl bg-accentSoft px-4 py-4"
          >
            <Text className="text-base font-semibold text-accent">
              ⏩ Shift the rest of today +30 min
            </Text>
            <Text className="mt-0.5 text-xs text-muted">
              Everything simply starts a little later.
            </Text>
          </SpringyPressable>
        </Animated.View>
      )}

      <SpringyPressable
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          setOpen((v) => !v);
        }}
        pressedScale={0.9}
        className="absolute bottom-6 right-5 h-16 w-16 items-center justify-center rounded-full"
        style={{
          backgroundColor: PALETTE.accent,
          elevation: 8,
          shadowColor: PALETTE.accent,
          shadowOpacity: 0.4,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 6 },
        }}
      >
        <Text className="text-xl font-bold text-white">
          {open ? "✕" : "Oops"}
        </Text>
      </SpringyPressable>
    </>
  );
}
