import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface Props {
  size: number;
  strokeWidth: number;
  /** 0..1 — how much of the session is left right now. */
  progress: number;
  /** ms until the session ends; the arc animates linearly to empty over this. */
  remainingMs: number;
  color: string;
  trackColor: string;
  children?: React.ReactNode;
}

/**
 * A shrinking ring that makes remaining time *visible* — the arc drains
 * smoothly on the UI thread instead of ticking once a second.
 */
export function CountdownRing({
  size,
  strokeWidth,
  progress,
  remainingMs,
  color,
  trackColor,
  children,
}: Props) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const animated = useSharedValue(progress);

  useEffect(() => {
    animated.value = progress;
    if (remainingMs > 0 && progress > 0) {
      animated.value = withTiming(0, {
        duration: remainingMs,
        easing: Easing.linear,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - animated.value),
  }));

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={trackColor}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${circumference}`}
          animatedProps={animatedProps}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View className="absolute inset-0 items-center justify-center">
        {children}
      </View>
    </View>
  );
}
