import { useEffect, useMemo } from "react";
import { Dimensions, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";

const CONFETTI_COLORS = [
  "#8FCDB0",
  "#B7A6E3",
  "#F2B393",
  "#93C4E5",
  "#E7D48D",
  "#7C6FDE",
  "#4CAF8E",
];

const PARTICLE_COUNT = 42;
const DURATION_MS = 1400;
const GRAVITY = 1100; // px/s²

interface ParticleSpec {
  vx: number;
  vy: number;
  spin: number;
  size: number;
  color: string;
  isRound: boolean;
}

function makeSpecs(): ParticleSpec[] {
  return Array.from({ length: PARTICLE_COUNT }, () => {
    // burst upward in a ~120° fan
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * (Math.PI / 1.5);
    const speed = 380 + Math.random() * 380;
    return {
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      spin: (Math.random() - 0.5) * 1080,
      size: 7 + Math.random() * 7,
      color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
      isRound: Math.random() > 0.5,
    };
  });
}

function Particle({
  progress,
  spec,
  originX,
  originY,
}: {
  progress: SharedValue<number>;
  spec: ParticleSpec;
  originX: number;
  originY: number;
}) {
  const style = useAnimatedStyle(() => {
    const t = progress.value * (DURATION_MS / 1000);
    const x = originX + spec.vx * t;
    const y = originY + spec.vy * t + 0.5 * GRAVITY * t * t;
    const fade =
      progress.value < 0.7 ? 1 : Math.max(1 - (progress.value - 0.7) / 0.3, 0);
    return {
      opacity: fade,
      transform: [
        { translateX: x },
        { translateY: y },
        { rotate: `${spec.spin * progress.value}deg` },
      ],
    };
  });

  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          width: spec.size,
          height: spec.isRound ? spec.size : spec.size * 1.8,
          borderRadius: spec.isRound ? spec.size / 2 : 2,
          backgroundColor: spec.color,
        },
        style,
      ]}
    />
  );
}

/**
 * A single celebratory burst. Mount it (e.g. keyed by completion count) and
 * it fires immediately from just above the Done button.
 */
export function Confetti() {
  const progress = useSharedValue(0);
  const specs = useMemo(makeSpecs, []);
  const { width, height } = Dimensions.get("window");

  useEffect(() => {
    progress.value = withTiming(1, {
      duration: DURATION_MS,
      easing: Easing.out(Easing.quad),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View
      pointerEvents="none"
      className="absolute inset-0 z-50"
      style={{ overflow: "hidden" }}
    >
      {specs.map((spec, i) => (
        <Particle
          key={i}
          progress={progress}
          spec={spec}
          originX={width / 2}
          originY={height * 0.72}
        />
      ))}
    </View>
  );
}
