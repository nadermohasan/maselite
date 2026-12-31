import { Capacitor } from "@capacitor/core";
import { Haptics, ImpactStyle, NotificationType } from "@capacitor/haptics";

const ADMIN_PREFERENCES_KEY = "ma-admin-preferences";
const DEDUPE_WINDOW_MS = 85;

let lastFeedbackAt = 0;

/**
 * Reads the saved haptics preference at call time so changes made in the
 * administrator settings apply immediately to every screen in the app.
 */
function isHapticsEnabled() {
  if (!Capacitor.isNativePlatform()) return false;

  try {
    const preferences = JSON.parse(
      window.localStorage.getItem(ADMIN_PREFERENCES_KEY) || "{}",
    );
    return preferences?.haptics !== false;
  } catch {
    return true;
  }
}

function canPlayFeedback() {
  const now = Date.now();
  // One physical interaction should produce one vibration, even when a screen
  // action and a toast both request feedback in the same event cycle.
  if (now - lastFeedbackAt < DEDUPE_WINDOW_MS) return false;

  lastFeedbackAt = now;
  return true;
}

/** Light/medium/heavy impact feedback for ordinary interactions. */
export async function triggerHaptic(style = "Light") {
  if (!isHapticsEnabled()) return;

  const resolvedStyle = ImpactStyle[style] || ImpactStyle.Light;
  if (!canPlayFeedback()) return;

  try {
    await Haptics.impact({ style: resolvedStyle });
  } catch {
    // Haptics are an enhancement; unsupported devices must remain usable.
  }
}

/** Success/error/warning feedback for completed or failed operations. */
export async function triggerNotificationHaptic(type = "Success") {
  if (!isHapticsEnabled()) return;

  const resolvedType = NotificationType[type] || NotificationType.Success;
  if (!canPlayFeedback()) return;

  try {
    await Haptics.notification({ type: resolvedType });
  } catch {
    // Do not interrupt the operation if the native haptics plugin is absent.
  }
}

export const haptics = {
  light: () => triggerHaptic("Light"),
  medium: () => triggerHaptic("Medium"),
  heavy: () => triggerHaptic("Heavy"),
  success: () => triggerNotificationHaptic("Success"),
  warning: () => triggerNotificationHaptic("Warning"),
  error: () => triggerNotificationHaptic("Error"),
};
