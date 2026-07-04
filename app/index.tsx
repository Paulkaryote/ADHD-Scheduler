import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function TodayScreen() {
  return (
    <SafeAreaView className="flex-1 bg-paper">
      <View className="flex-1 items-center justify-center px-8">
        <Text className="text-2xl font-bold text-ink">Today</Text>
        <Text className="mt-2 text-center text-muted">
          Brain Dump and timeline coming in the next step.
        </Text>
      </View>
    </SafeAreaView>
  );
}
