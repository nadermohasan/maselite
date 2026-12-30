import { useState } from "react";

const DEFAULT_ICON_SRC = "/assets/logoFooter.png";

export default function Footer({ version = "1.0.0", logoSrc = DEFAULT_ICON_SRC }) {
  return (
    <footer className="app-footer" aria-label="تذييل التطبيق">
      <div className="app-footer__rule" aria-hidden="true" />

      <div className="app-footer__credits" dir="ltr">
        <CreditLine icon={<BrandMarkIcon logoSrc={logoSrc} />}>
          <span>Powered by</span>
          <strong>Moh'd Abu Sulieman</strong>
        </CreditLine>
        <CreditLine icon={<CodeIcon />}>
          <span>Developed by:</span>
          <strong>Nader Mohamed</strong>
        </CreditLine>
      </div>

      {version ? (
        <span className="app-footer__version" dir="ltr">
          Official Version {version}
        </span>
      ) : null}

      <style>{`
        .app-footer {
          --footer-text: var(--ink-body, #465A75);
          --footer-muted: var(--ink-muted, #667892);
          --footer-accent: var(--accent, #315FA8);
          --footer-icon-size: 14px;
          --footer-line-height: 22px;

          display: flex;
          flex-direction: column;
          align-items: center;
          width: 100%;
          padding: 10px 12px calc(8px + env(safe-area-inset-bottom, 0px));
          color: var(--footer-muted);
          background: transparent;
          font-family: 'Cairo', 'Noto Sans Arabic', -apple-system, BlinkMacSystemFont, system-ui, sans-serif;
          -webkit-text-size-adjust: 100%;
          text-size-adjust: 100%;
          user-select: none;
          -webkit-user-select: none;
          -webkit-tap-highlight-color: transparent;
          touch-action: manipulation;
        }

        .app-footer__rule {
          width: 100%;
          max-width: 340px;
          height: 1px;
          margin: 0 auto 12px;
          background: linear-gradient(
            90deg,
            transparent 0%,
            color-mix(in srgb, var(--footer-muted) 28%, transparent) 18%,
            color-mix(in srgb, var(--footer-muted) 28%, transparent) 82%,
            transparent 100%
          );
        }

        .app-footer__credits {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 5px;
          width: 100%;
          max-width: 100%;
          direction: ltr;
        }

        .app-footer__line {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          max-width: 100%;
          min-height: var(--footer-line-height);
          margin: 0;
          padding: 0 4px;
          color: var(--footer-muted);
          font-size: 11.5px;
          font-weight: 600;
          line-height: 1.5;
          text-align: center;
          white-space: normal;
          unicode-bidi: isolate;
        }

        .app-footer__line-copy {
          display: inline-flex;
          flex-wrap: wrap;
          align-items: baseline;
          justify-content: center;
          column-gap: 5px;
          row-gap: 1px;
          min-width: 0;
          text-align: center;
        }

        .app-footer__line span {
          color: var(--footer-muted);
          opacity: .92;
        }

        .app-footer__line strong {
          color: var(--footer-text);
          font-size: 11.5px;
          font-weight: 800;
          letter-spacing: -0.12px;
        }

        .app-footer__icon-wrap {
          display: inline-flex;
          flex: 0 0 var(--footer-icon-size);
          align-items: center;
          justify-content: center;
          width: var(--footer-icon-size);
          height: var(--footer-icon-size);
          color: var(--footer-accent);
          opacity: .85;
          transform: translateY(0.5px);
        }

        .app-footer__icon {
          display: block;
          width: 100%;
          height: 100%;
          fill: none;
          stroke: currentColor;
          stroke-width: 2;
          stroke-linecap: round;
          stroke-linejoin: round;
        }

        .app-footer__logo-img {
          display: block;
          width: 100%;
          height: 100%;
          object-fit: contain;
          border-radius: 2px;
        }

        .app-footer__version {
          margin-top: 7px;
          color: var(--footer-muted);
          font-size: 9.5px;
          font-weight: 600;
          line-height: 1.2;
          opacity: .78;
          font-variant-numeric: tabular-nums;
          letter-spacing: .3px;
          text-align: center;
        }

        /* أندرويد: شاشات ضيقة */
        @media (max-width: 360px) {
          .app-footer {
            padding-inline: 8px;
            --footer-icon-size: 13px;
            --footer-line-height: 20px;
          }
          .app-footer__line,
          .app-footer__line strong {
            font-size: 10.5px;
          }
          .app-footer__version {
            font-size: 9px;
          }
        }

        /* أندرويد: شاشات قصيرة (landscape أو صغيرة) */
        @media (max-height: 640px) {
          .app-footer {
            padding-top: 6px;
            padding-bottom: calc(5px + env(safe-area-inset-bottom, 0px));
          }
          .app-footer__rule {
            margin-bottom: 8px;
          }
          .app-footer__credits {
            gap: 3px;
          }
          .app-footer__line {
            min-height: 18px;
          }
          .app-footer__version {
            margin-top: 5px;
          }
        }

        /* الوضع الداكن: تباين أوضح */
        .is-theme-dark .app-footer,
        [data-theme="dark"] .app-footer {
          --footer-text: var(--ink-primary, #E5EAF2);
          --footer-muted: var(--ink-muted, #91A0B4);
          --footer-accent: var(--accent, #A9C4F0);
        }

        @media (prefers-reduced-motion: reduce) {
          .app-footer *,
          .app-footer *::before,
          .app-footer *::after {
            animation-duration: .01ms !important;
            transition-duration: .01ms !important;
          }
        }
      `}</style>
    </footer>
  );
}

function CreditLine({ icon, children }) {
  return (
    <div className="app-footer__line">
      <span className="app-footer__icon-wrap" aria-hidden="true">
        {icon}
      </span>
      <bdi className="app-footer__line-copy">{children}</bdi>
    </div>
  );
}

function CodeIcon() {
  return (
    <svg className="app-footer__icon" viewBox="0 0 24 24" aria-hidden="true">
      <polyline points="16 18 22 12 16 6" />
      <polyline points="8 6 2 12 8 18" />
    </svg>
  );
}

function BrandMarkIcon({ logoSrc }) {
  const [failed, setFailed] = useState(false);

  if (!logoSrc || failed) {
    return (
      <svg className="app-footer__icon" viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <path d="M8 15V9l4 4 4-4v6" />
      </svg>
    );
  }

  return (
    <img
      src={logoSrc}
      alt=""
      aria-hidden="true"
      className="app-footer__logo-img"
      onError={() => setFailed(true)}
    />
  );
}
