import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Capacitor } from "@capacitor/core";
import { App as CapacitorApp } from "@capacitor/app";
import { StatusBar, Style } from "@capacitor/status-bar";
import { Keyboard, KeyboardResize } from "@capacitor/keyboard";
import { Network } from "@capacitor/network";
import { SplashScreen } from "@capacitor/splash-screen";
import { toast } from "react-hot-toast";

// المسارات اللي لو المستخدم ضغط Back وهي مفتوحة → نأكد الخروج
const CONFIRM_EXIT_ROUTES = ["/exam", "/test", "/quiz", "/questions"];

// المسارات الجذرية → Back = خروج من التطبيق
const EXIT_ROUTES = ["/", "/login", "/dashboard", "/admin", "/admin-dashboard"];

export default function NativeBridge() {
  const navigate = useNavigate();
  const location = useLocation();
  const [online, setOnline] = useState(true);

  // ---------- 1) Status Bar + Keyboard + Splash ----------
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    StatusBar.setStyle({ style: Style.Light }).catch(() => {});
    StatusBar.setBackgroundColor({ color: "#ffffff" }).catch(() => {});
    StatusBar.setOverlaysWebView({ overlay: false }).catch(() => {});

    Keyboard.setResizeMode({ mode: KeyboardResize.Body }).catch(() => {});
    Keyboard.setScroll({ isDisabled: false }).catch(() => {});

    const t = setTimeout(() => {
      SplashScreen.hide({ fadeOutDuration: 150 }).catch(() => {});
    }, 100);

    return () => clearTimeout(t);
  }, []);

  // ---------- 2) Back Button ----------
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    const listenerPromise = CapacitorApp.addListener("backButton", () => {
      const path = location.pathname;

      if (CONFIRM_EXIT_ROUTES.some((r) => path.startsWith(r))) {
        const ok = window.confirm(
          "هل تريد الخروج؟ سيتم فقدان إجاباتك الحالية."
        );
        if (ok) navigate("/dashboard");
        return;
      }

      if (EXIT_ROUTES.includes(path)) {
        CapacitorApp.exitApp();
        return;
      }

      window.history.back();
    });

    return () => {
      listenerPromise.then((l) => l.remove());
    };
  }, [location.pathname, navigate]);

  // ---------- 3) Network Banner ----------
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let handle;
    Network.addListener("networkStatusChange", (status) => {
      setOnline(status.connected);
      if (!status.connected) {
        toast.error("لا يوجد اتصال بالإنترنت", { id: "net-offline" });
      }
    }).then((h) => {
      handle = h;
    });

    Network.getStatus().then((s) => {
      setOnline(s.connected);
    });

    return () => handle?.remove();
  }, []);

  // ---------- 4) Class "native" للـCSS ----------
  useEffect(() => {
    if (Capacitor.isNativePlatform()) {
      document.documentElement.classList.add("native");
      document.body.classList.add("native");
    }
  }, []);

  // ---------- 5) بانر offline ----------
  if (!online && Capacitor.isNativePlatform()) {
    return (
      <div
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
          fontWeight: 600,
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