import { Toaster } from "react-hot-toast";

/**
 * Single notification surface for the whole application.
 * Keep layout, spacing, typography and status colors centralized here so every
 * screen receives the same Android-friendly toast treatment.
 */
export default function AppToaster() {
  return (
    <Toaster
      position="top-center"
      reverseOrder={false}
      gutter={10}
      containerStyle={{
        top: "calc(env(safe-area-inset-top, 0px) + 14px)",
        left: "max(12px, env(safe-area-inset-left, 0px))",
        right: "max(12px, env(safe-area-inset-right, 0px))",
        zIndex: 99999,
      }}
      toastOptions={{
        duration: 3600,
        className: "maselite-toast",
        style: {
          direction: "rtl",
          textAlign: "right",
          display: "flex",
          alignItems: "center",
          gap: "10px",
          width: "fit-content",
          maxWidth: "min(440px, calc(100vw - 28px))",
          minHeight: "48px",
          padding: "12px 15px",
          border: "1px solid #E3EAF3",
          borderRadius: "16px",
          background: "rgba(255,255,255,.98)",
          color: "#172B4D",
          boxShadow: "0 10px 32px rgba(18, 39, 69, .14)",
          fontFamily: "Cairo, system-ui, sans-serif",
          fontSize: "14px",
          fontWeight: 700,
          lineHeight: 1.55,
          wordBreak: "break-word",
        },
        success: {
          duration: 3000,
          iconTheme: { primary: "#16845B", secondary: "#FFFFFF" },
          style: { borderColor: "#CDE9DA" },
        },
        error: {
          duration: 4200,
          iconTheme: { primary: "#C2413A", secondary: "#FFFFFF" },
          style: { borderColor: "#F1D1CE" },
        },
      }}
    />
  );
}
