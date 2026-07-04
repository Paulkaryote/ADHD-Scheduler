import { useLocalSearchParams, useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useTaskStore } from "../../src/store/useTaskStore";

// Placeholder — the full "Now" focus mode with the visual countdown lands in
// the next build step.
export default function FocusScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const task = useTaskStore((s) => s.tasks.find((t) => t.id === id));

  return (
    <SafeAreaView className="flex-1 items-center justify-center bg-paper px-8">
      <Text className="text-center text-3xl font-bold text-ink">
        {task?.title ?? "Task"}
      </Text>
      <Pressable
        onPress={() => router.back()}
        className="mt-8 rounded-full bg-accentSoft px-6 py-3"
      >
        <Text className="font-semibold text-accent">Back</Text>
      </Pressable>
    </SafeAreaView>
  );
}
