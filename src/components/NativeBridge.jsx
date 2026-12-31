import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Capacitor } from "@capacitor/core";
import { StatusBar, Style } from "@capacitor/status-bar";
import { Keyboard, KeyboardResize } from "@capacitor/keyboard";
import { Network } from "@capacitor/network";
import { SplashScreen } from "@capacitor/splash-screen";
import { toast } from "../utils/toast";
import { triggerHaptic } from "../utils/haptics";
import { useBackButton } from "../hooks/useBackButton";

function getInteractiveTarget(target) {
  let node = target instanceof Element ? target : target?.parentElement;

  for (let depth = 0; node && depth < 6; depth += 1, node = node.parentElement) {
    const isSemanticControl = node.matches(
      "button, a[href], [role='button'], [role='tab'], [role='switch'], [role='checkbox'], [role='radio'], input[type='checkbox'], input[type='radio'], select, summary, [data-haptic]",
    );
    let hasPointerCursor = false;

    if (!isSemanticControl) {
      try {
        hasPointerCursor = window.getComputedStyle(node).cursor === "pointer";
      } catch {
        hasPointerCursor = false;
      }
    }

    if (isSemanticControl || hasPointerCursor) {
      if (
        node.hasAttribute("disabled") ||
        node.getAttribute("aria-disabled") === "true" ||
        node.dataset.haptics === "off"
      ) {
        return null;
      }
      return node;
    }
  }

  return null;
}

export default function NativeBridge() {
  const navigate = useNavigate();
  const location = useLocation();
  const [online, setOnline] = useState(true);

  // Lowest-priority Back handler: screen hooks and open overlays always run first.
  // A root screen remains open; no native application exit is requested.
  useBackButton(() => {
    const historyIndex = Number(window.history.state?.idx);
    if (Number.isInteger(historyIndex) && historyIndex > 0) {
      navigate(-1);
      return;
    }

    if (location.pathname !== "/" && location.pathname !== "/login") {
      navigate("/login", { replace: true });
    }
  }, true, -100);

  // ---------- 1) Status Bar + Keyboard + Splash ----------
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return undefined;

    StatusBar.setStyle({ style: Style.Light }).catch(() => {});
    StatusBar.setBackgroundColor({ color: "#ffffff" }).catch(() => {});
    StatusBar.setOverlaysWebView({ overlay: false }).catch(() => {});

    Keyboard.setResizeMode({ mode: KeyboardResize.Body }).catch(() => {});
    Keyboard.setScroll({ isDisabled: false }).catch(() => {});

    const splashTimer = window.setTimeout(() => {
      SplashScreen.hide({ fadeOutDuration: 150 }).catch(() => {});
    }, 100);

    return () => window.clearTimeout(splashTimer);
  }, []);

  // ---------- 2) App-wide native haptics ----------
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return undefined;

    const handleInteractiveClick = (event) => {
      const control = getInteractiveTarget(event.target);
      if (!control) return;
      triggerHaptic(control.dataset.haptic || "Light");
    };

    // Run after screen click handlers so their success/error haptics take priority.
    // One delegated listener adds a light default only when the action did not vibrate.
    document.addEventListener("click", handleInteractiveClick);
    return () => document.removeEventListener("click", handleInteractiveClick);
  }, []);

  // ---------- 3) Network status ----------
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return undefined;

    let networkListener;
    let active = true;

    Network.addListener("networkStatusChange", (status) => {
      if (!active) return;
      setOnline(status.connected);
      if (!status.connected) {
        // Network notification: let the user know that online actions are unavailable.
        // إشعار error: يوضح سبب تعذّر العملية أو فشلها، ويوجه المستخدم لمعرفة أن الإجراء لم يكتمل.
        toast.error("لا يوجد اتصال بالإنترنت", { id: "net-offline" });
      } else {
        toast.dismiss("net-offline");
      }
    })
      .then((listener) => {
        if (active) networkListener = listener;
        else listener?.remove?.();
      })
      .catch((error) => console.warn("Network listener failed:", error));

    Network.getStatus()
      .then((status) => {
        if (active) setOnline(status.connected);
      })
      .catch((error) => console.warn("Could not read network status:", error));

    return () => {
      active = false;
      networkListener?.remove?.();
    };
  }, []);

  // ---------- 4) Native CSS class ----------
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return undefined;

    document.documentElement.classList.add("native");
    document.body.classList.add("native");

    return () => {
      document.documentElement.classList.remove("native");
      document.body.classList.remove("native");
    };
  }, []);

  // ---------- 5) Offline banner ----------
  if (!online && Capacitor.isNativePlatform()) {
    return (
      <div
        role="status"
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          background: "#dc2626",
          color: "#fff",
          padding: "8px 16px",
          textAlign: "center",
          fontSize: "0.85rem",
          fontWeight: 700,
          zIndex: 10000,
          fontFamily: "'Cairo', sans-serif",
        }}
      >
        ⚠️ لا يوجد اتصال بالإنترنت
      </div>
    );
  }

  return null;
}
