import { useEffect, useRef } from "react";
import { App } from "@capacitor/app";

/**
 * يسجل مستمعًا لزر الرجوع في Android.
 * - يعمل فقط على المنصات الأصلية (Android/iOS).
 * - يقبل handler عادي أو async (مهم للـ ConfirmDialog).
 * - يستخدم ref حتى يحصل دائمًا على أحدث نسخة من الـ handler
 *   دون الحاجة لإعادة تسجيل المستمع.
 */
export function useBackButton(handler, enabled = true) {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    if (!enabled) return undefined;
    if (typeof window === "undefined") return undefined;
    if (!window.Capacitor?.isNativePlatform?.()) return undefined;

    let listener = null;
    let disposed = false;

    (async () => {
      try {
        const l = await App.addListener("backButton", (event) => {
          try {
            const result = handlerRef.current?.(event);
            if (result && typeof result.catch === "function") {
              result.catch((err) =>
                console.warn("Back button handler error:", err)
              );
            }
          } catch (err) {
            console.warn("Back button handler error:", err);
          }
        });
        if (disposed) l?.remove?.();
        else listener = l;
      } catch (err) {
        console.warn("Could not attach back button listener:", err);
      }
    })();

    return () => {
      disposed = true;
      listener?.remove?.();
    };
  }, [enabled]);
}
