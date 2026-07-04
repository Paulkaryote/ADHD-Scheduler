import { Text, View } from "react-native";
import Animated, { useAnimatedStyle, withTiming } from "react-native-reanimated";

import { CATEGORY_COLORS } from "../theme/colors";
import { useDragContext } from "./DragContext";

const GHOST_WIDTH = 220;

/**
 * The floating chip that follows the finger during a cross-container drag.
 * Rendered once at screen level; content comes from the task being dragged.
 */
export function DragGhost() {
  const { ghostX, ghostY, ghostShown, draggingTask } = useDragContext();

  const style = useAnimatedStyle(() => ({
    opacity: withTiming(ghostShown.value, { duration: 120 }),
    transform: [
      { translateX: ghostX.value - GHOST_WIDTH / 2 },
      { translateY: ghostY.value - 60 },
      { scale: withTiming(ghostShown.value ? 1.05 : 0.9, { duration: 120 }) },
    ],
  }));

  if (!draggingTask) return null;
  const colors = CATEGORY_COLORS[draggingTask.color];

  return (
    <Animated.View
      pointerEvents="none"
      className="absolute left-0 top-0 z-50"
      style={[{ width: GHOST_WIDTH }, style]}
    >
      <View
        className="flex-row items-center rounded-2xl px-4 py-3"
        style={{
          backgroundColor: colors.fill,
          borderWidth: 1.5,
          borderColor: colors.edge,
          shadowColor: "#000",
          shadowOpacity: 0.15,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 6 },
          elevation: 8,
        }}
      >
        <Text
          className="flex-1 text-base font-semibold"
          style={{ color: colors.text }}
          numberOfLines={1}
        >
          {draggingTask.title}
        </Text>
        <Text className="ml-2 text-xs" style={{ color: colors.text }}>
          {draggingTask.durationMinutes}m
        </Text>
      </View>
    </Animated.View>
  );
}
