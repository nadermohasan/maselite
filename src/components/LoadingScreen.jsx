import React from "react";

/**
 * Loading Screen موحّد
 * - بيعتمد على `loading` state حقيقية في الصفحة
 * - الشاشة بتظهر طالما `loading === true`
 * - بتختفي لما `loading` تتحول لـ`false` (بعد جلب البيانات)
 */
export default function LoadingScreen({
  title = "جارٍ التحميل...",
  subtitle = "يرجى الانتظار...",
}) {
  return (
    <div className="qls" role="status" aria-live="polite" aria-label={title}>
      <div className="qls-glow qls-glow-a" />
      <div className="qls-glow qls-glow-b" />

      <div className="qls-content">
        <div className="qls-logo">
          <img
            src="https://i.imgur.com/U5iofms.png"
            alt="Logo"
            className="qls-logo-img"
            draggable={false}
          />
        </div>

        <div className="qls-text">
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>

        <div className="qls-progress" aria-hidden="true">
          <div className="qls-progress-fill" />
        </div>
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@500;600;700;800&display=swap');

        .qls {
          position: fixed;
          inset: 0;
          z-index: 9999;
          display: grid;
          place-items: center;
          padding: calc(20px + env(safe-area-inset-top, 0px)) 24px calc(24px + env(safe-area-inset-bottom, 0px));
          background: radial-gradient(120% 80% at 50% 0%, #eef4ff 0%, #f5f7fb 55%, #eef2f8 100%);
          font-family: 'Cairo', system-ui, sans-serif;
          overflow: hidden;
          direction: rtl;
        }

        .qls-glow {
          position: absolute;
          border-radius: 50%;
          filter: blur(80px);
          pointer-events: none;
          z-index: 0;
          opacity: 0.7;
        }
        .qls-glow-a {
          width: 420px; height: 420px;
          top: -160px; right: -120px;
          background: radial-gradient(circle, rgba(96,165,250,0.35), transparent 70%);
        }
        .qls-glow-b {
          width: 380px; height: 380px;
          bottom: -160px; left: -120px;
          background: radial-gradient(circle, rgba(147,197,253,0.35), transparent 70%);
        }

        .qls-content {
          position: relative;
          z-index: 1;
          width: 100%;
          max-width: 320px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 22px;
          text-align: center;
        }

        .qls-logo {
          position: relative;
          display: grid;
          place-items: center;
          width: 200px;
          height: 200px;
        }

        .qls-logo::before {
          content: "";
          position: absolute;
          inset: 10%;
          border-radius: 50%;
          background: radial-gradient(circle, rgba(37,99,235,0.35), transparent 40%);
          filter: blur(18px);
          z-index: 0;
          animation: qlsGlow 2.6s ease-in-out infinite;
        }

        .qls-logo-img {
          position: relative;
          z-index: 1;
          width: 96px;
          height: 96px;
          object-fit: contain;
          -webkit-user-drag: none;
          user-select: none;
          filter:
            drop-shadow(0 10px 24px rgba(37,99,235,0.35))
            drop-shadow(0 4px 10px rgba(15,23,42,0.12));
          animation: qlsBreath 2.6s ease-in-out infinite;
        }

        @keyframes qlsBreath {
          0%, 100% {
            transform: translateY(0) scale(1);
            filter:
              drop-shadow(0 10px 24px rgba(37,99,235,0.35))
              drop-shadow(0 4px 10px rgba(15,23,42,0.12));
          }
          50% {
            transform: translateY(-4px) scale(1.04);
            filter:
              drop-shadow(0 16px 34px rgba(37,99,235,0.45))
              drop-shadow(0 6px 14px rgba(15,23,42,0.16));
          }
        }

        @keyframes qlsGlow {
          0%, 100% { opacity: 0.6; transform: scale(1); }
          50% { opacity: 1; transform: scale(1.1); }
        }

        .qls-text h2 {
          margin: 0 0 6px;
          font-size: 1.15rem;
          font-weight: 800;
          color: #0f172a;
          letter-spacing: -0.2px;
        }
        .qls-text p {
          margin: 0;
          font-size: 0.86rem;
          color: #64748b;
          font-weight: 500;
        }

        .qls-progress {
          width: 100%;
          height: 3px;
          background: rgba(37,99,235,0.10);
          border-radius: 999px;
          overflow: hidden;
          position: relative;
        }
        .qls-progress-fill {
          position: absolute;
          top: 0; left: 0;
          height: 100%;
          width: 35%;
          border-radius: 999px;
          background: linear-gradient(90deg, #60a5fa, #2563eb, #60a5fa);
          animation: qlsSlide 1.6s cubic-bezier(0.4, 0, 0.2, 1) infinite;
        }
        @keyframes qlsSlide {
          0% { transform: translateX(-120%); }
          100% { transform: translateX(400%); }
        }

        @media (prefers-reduced-motion: reduce) {
          .qls-logo-img,
          .qls-logo::before,
          .qls-progress-fill {
            animation: none !important;
          }
        }
      `}</style>
    </div>
  );
}
