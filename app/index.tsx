import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { BrainDump } from "../src/components/BrainDump";
import { DragProvider } from "../src/components/DragContext";
import { DragGhost } from "../src/components/DragGhost";
import { Timeline } from "../src/components/Timeline";
import { useTaskStore } from "../src/store/useTaskStore";

export default function TodayScreen() {
  const points = useTaskStore((s) => s.points);

  return (
    <DragProvider>
      <SafeAreaView className="flex-1 bg-paper" edges={["top"]}>
        {/* header */}
        <View className="flex-row items-center justify-between px-4 pb-1 pt-2">
          <View>
            <Text className="text-2xl font-bold text-ink">Today</Text>
            <Text className="text-xs text-muted">One thing at a time.</Text>
          </View>
          <View className="rounded-full bg-accentSoft px-3 py-1.5">
            <Text className="text-sm font-bold text-accent">★ {points}</Text>
          </View>
        </View>

        <BrainDump />

        <View className="mx-4 mb-1 mt-3 h-[1px] bg-line" />

        <Timeline />

        <DragGhost />
      </SafeAreaView>
    </DragProvider>
  );
}
