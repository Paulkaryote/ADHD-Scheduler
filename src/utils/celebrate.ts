import * as Haptics from "expo-haptics";

/**
 * The "deeply satisfying" completion buzz: a success notification followed by
 * two quick impacts, like a little drumroll in your hand.
 */
export function celebrateHaptics() {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
    () => {},
  );
  setTimeout(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
  }, 120);
  setTimeout(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
  }, 260);
}
