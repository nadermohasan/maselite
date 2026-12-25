import { registerPlugin, Capacitor } from "@capacitor/core";

// نسجّل الـNative Plugin اللي عملناه في Java
// الاسم "PrivacyScreen" لازم يطابق @CapacitorPlugin(name = "PrivacyScreen")
const PrivacyScreenNative = registerPlugin("PrivacyScreen");

export const PrivacyScreen = {
  /**
   * يفعّل FLAG_SECURE → يمنع screenshots + screen recording + Recent Apps preview
   */
  async enable() {
    if (Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android") {
      try {
        await PrivacyScreenNative.enable();
      } catch (e) {
        console.warn("[PrivacyScreen] enable failed:", e);
      }
    }
  },

  /**
   * يشيل FLAG_SECURE → يسمح بالـscreenshots تاني
   */
  async disable() {
    if (Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android") {
      try {
        await PrivacyScreenNative.disable();
      } catch (e) {
        console.warn("[PrivacyScreen] disable failed:", e);
      }
    }
  },
};