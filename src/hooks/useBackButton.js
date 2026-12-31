import { useEffect, useId, useRef } from "react";
import { App } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import { triggerHaptic } from "../utils/haptics";

// All screens share one native listener. The most recently mounted handler at
// the highest priority owns Back, so overlays and page-level behavior win.
const backHandlers = new Map();
let nativeListener = null;
let nativeListenerPromise = null;
let registrationOrder = 0;

function dispatchBackButton(event) {
  const handlers = [...backHandlers.values()].sort(
    (a, b) => b.priority - a.priority || b.order - a.order,
  );

  for (const entry of handlers) {
    try {
      const result = entry.handler?.(event);
      if (result === false) continue;
      // Hardware Back is also a user interaction, so provide one subtle native
      // response. The haptics utility de-duplicates feedback from the same action.
      triggerHaptic("Light");
      if (result && typeof result.then === "function") {
        result.catch((error) => console.warn("Back button handler error:", error));
      }
      return;
    } catch (error) {
      console.warn("Back button handler error:", error);
      return;
    }
  }
}

function ensureNativeListener() {
  if (nativeListener || nativeListenerPromise || backHandlers.size === 0) return;

  const pending = App.addListener("backButton", dispatchBackButton);
  nativeListenerPromise = pending;

  pending
    .then((listener) => {
      // A screen may have unmounted while Capacitor was registering the event.
      if (nativeListenerPromise !== pending || backHandlers.size === 0) {
        listener?.remove?.();
        return;
      }
      nativeListener = listener;
    })
    .catch((error) => {
      if (nativeListenerPromise === pending) nativeListenerPromise = null;
      console.warn("Could not attach Android back-button listener:", error);
    });
}

function removeNativeListenerWhenIdle() {
  if (backHandlers.size > 0) return;

  const currentListener = nativeListener;
  const pending = nativeListenerPromise;
  nativeListener = null;
  nativeListenerPromise = null;

  if (currentListener) {
    currentListener.remove?.();
    return;
  }

  // If registration is still in flight, remove the listener as soon as it resolves.
  if (pending) {
    pending
      .then((listener) => {
        if (backHandlers.size === 0 && nativeListenerPromise !== pending) {
          listener?.remove?.();
        }
      })
      .catch(() => {});
  }
}

/**
 * Register a screen-level Android Back handler.
 * Higher priorities are useful for transient overlays; the default is 0.
 * Returning false allows a lower-priority handler to process the same press.
 */
export function useBackButton(handler, enabled = true, priority = 0) {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;
  const id = useId();

  useEffect(() => {
    if (!enabled || !Capacitor.isNativePlatform()) return undefined;

    backHandlers.set(id, {
      handler: (event) => handlerRef.current?.(event),
      priority,
      order: ++registrationOrder,
    });
    ensureNativeListener();

    return () => {
      backHandlers.delete(id);
      removeNativeListenerWhenIdle();
    };
  }, [enabled, id, priority]);
}
