import { registerPlugin, Capacitor } from "@capacitor/core";

// This name must match @CapacitorPlugin(name = "PrivacyScreen") in Android.
const NativePrivacyScreen = registerPlugin("PrivacyScreen");

// Keep native calls in order. A quick navigation can otherwise queue an enable
// from the exam screen after its cleanup has already requested disable.
let operationQueue = Promise.resolve();

function enqueuePrivacyAction(action) {
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== "android") {
    return Promise.resolve();
  }

  operationQueue = operationQueue
    .catch(() => undefined)
    .then(async () => {
      try {
        if (action === "enable") {
          await NativePrivacyScreen.enable();
        } else {
          await NativePrivacyScreen.disable();
        }
      } catch (error) {
        console.warn(`[PrivacyScreen] ${action} failed:`, error);
      }
    });

  return operationQueue;
}

export const PrivacyScreen = {
  /** Enable FLAG_SECURE while an active exam is being displayed. */
  enable() {
    return enqueuePrivacyAction("enable");
  },

  /** Remove FLAG_SECURE when leaving the active exam or entering review/results. */
  disable() {
    return enqueuePrivacyAction("disable");
  },
};

export default PrivacyScreen;
