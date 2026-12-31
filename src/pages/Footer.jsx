import { useState } from "react";
import logoFooter from "../assets/logoFooter.png";

const DEFAULT_ICON_SRC = logoFooter;

export default function Footer({ version = "1.0.0", logoSrc = DEFAULT_ICON_SRC }) {
  return (
    <footer className="app-footer" aria-label="تذييل التطبيق">
      <div className="app-footer__inner">
        <div className="app-footer__credits" dir="ltr">
          <CreditLine icon={<BrandMarkIcon logoSrc={logoSrc} />}>
            <span className="app-footer__label">Powered by</span>
            <strong>Moh'd Abu Sulieman</strong>
          </CreditLine>

          <span className="app-footer__divider" aria-hidden="true" />

          <CreditLine icon={<CodeIcon />}>
            <span className="app-footer__label">Developed by</span>
            <strong>Nader Mohamed</strong>
          </CreditLine>
        </div>

        
      </div>

      <style>{`
        .app-footer {
          --footer-ink: var(--elite-text, var(--md-on-surface, #14233B));
          --footer-muted: var(--elite-text-muted, var(--md-on-surface-variant, #667892));
          --footer-accent: var(--elite-primary, var(--md-primary, #315FA8));
          --footer-line: var(--elite-border-soft, var(--md-outline, #DCE5EF));

          width: 100%;
          padding: 19px 14px calc(12px + env(safe-area-inset-bottom, 0px));
          color: var(--footer-muted);
          background: transparent;
          font-family: 'Cairo', 'Noto Sans Arabic', -apple-system, BlinkMacSystemFont, system-ui, sans-serif;
          -webkit-text-size-adjust: 100%;
          text-size-adjust: 100%;
          user-select: none;
          -webkit-user-select: none;
          -webkit-tap-highlight-color: transparent;
        }

        .app-footer__inner {
          width: 100%;
          max-width: 540px;
          margin: 0 auto;
        }

        /* Editorial signature: text and marks sit directly on the page, not in cards. */
        .app-footer__credits {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: clamp(13px, 3.5vw, 25px);
          width: 100%;
          direction: ltr;
        }

        .app-footer__line {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          min-width: 0;
          margin: 0;
          padding: 2px 0;
          color: var(--footer-muted);
          text-align: left;
          white-space: nowrap;
          flex: 0 1 auto;
        }

        .app-footer__icon-wrap {
          display: inline-flex;
          flex: 0 0 21px;
          align-items: center;
          justify-content: center;
          width: 21px;
          height: 21px;
          color: var(--footer-accent);
          opacity: .92;
        }

        .app-footer__icon {
          display: block;
          width: 18px;
          height: 18px;
          fill: none;
          stroke: currentColor;
          stroke-width: 1.8;
          stroke-linecap: round;
          stroke-linejoin: round;
        }

        .app-footer__logo-img {
          display: block;
          width: 21px;
          height: 21px;
          object-fit: contain;
        }

        .app-footer__line-copy {
          display: inline-flex;
          flex-direction: row;
          flex-wrap: nowrap;
          align-items: baseline;
          justify-content: center;
          gap: 4px;
          min-width: 0;
          line-height: 1.35;
          white-space: nowrap;
        }

        .app-footer__label {
          color: var(--footer-muted);
          font-size: 9.5px;
          font-weight: 600;
          letter-spacing: .12px;
          opacity: .9;
        }

        .app-footer__line strong {
          color: var(--footer-ink);
          font-size: 11.5px;
          font-weight: 800;
          letter-spacing: -.15px;
        }

        .app-footer__divider {
          display: block;
          flex: 0 0 1px;
          width: 1px;
          height: 27px;
          background: linear-gradient(180deg, transparent, var(--footer-line) 22%, var(--footer-line) 78%, transparent);
        }

        .app-footer__meta {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          margin-top: 12px;
        }

        .app-footer__meta-rule {
          display: block;
          width: 17px;
          height: 1px;
          background: var(--footer-line);
          opacity: .8;
        }

        .app-footer__version {
          color: var(--footer-muted);
          font-size: 8px;
          font-weight: 700;
          line-height: 1.2;
          letter-spacing: 1px;
          opacity: .78;
          font-variant-numeric: tabular-nums;
          text-align: center;
        }

        /* Compact screens keep both credits in one centered horizontal row. */
        @media (max-width: 430px) {
          .app-footer { padding-inline: 8px; padding-top: 15px; }
          .app-footer__credits {
            flex-direction: row;
            flex-wrap: nowrap;
            align-items: center;
            gap: clamp(7px, 2vw, 13px);
          }
          .app-footer__line { min-height: 22px; gap: 4px; }
          .app-footer__icon-wrap,
          .app-footer__logo-img { width: 17px; height: 17px; }
          .app-footer__icon-wrap { flex-basis: 17px; }
          .app-footer__line-copy { gap: 3px; }
          .app-footer__label { font-size: clamp(7.5px, 2vw, 9px); }
          .app-footer__line strong { font-size: clamp(8.4px, 2.25vw, 10.2px); letter-spacing: -.2px; }
          .app-footer__divider {
            width: 1px;
            height: 22px;
            flex-basis: 1px;
            background: linear-gradient(180deg, transparent, var(--footer-line) 20%, var(--footer-line) 80%, transparent);
          }
          .app-footer__meta { margin-top: 10px; }
        }

        @media (max-width: 340px) {
          .app-footer { padding-inline: 5px; }
          .app-footer__credits { gap: 6px; }
          .app-footer__line { gap: 3px; }
          .app-footer__icon-wrap,
          .app-footer__logo-img { width: 15px; height: 15px; }
          .app-footer__icon-wrap { flex-basis: 15px; }
          .app-footer__line-copy { gap: 2px; }
          .app-footer__line strong { font-size: 8px; }
          .app-footer__label { font-size: 7px; }
        }

        .ma-theme-dark .app-footer,
        .is-theme-dark .app-footer,
        [data-theme="dark"] .app-footer {
          --footer-ink: var(--elite-text-strong, var(--md-on-surface, #F1F5F9));
          --footer-muted: var(--elite-text-muted, var(--md-on-surface-variant, #A8B6C9));
          --footer-accent: var(--elite-primary, var(--md-primary, #A9C4F0));
          --footer-line: var(--elite-border-soft, var(--md-outline, #40516A));
        }

        @media (prefers-reduced-motion: reduce) {
          .app-footer *, .app-footer *::before, .app-footer *::after {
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
      <path d="m14 4-4 16" />
    </svg>
  );
}

function BrandMarkIcon({ logoSrc }) {
  const [failed, setFailed] = useState(false);

  if (!logoSrc || failed) {
    return (
      <svg className="app-footer__icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 19V5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21" />
        <path d="M8 8h8M8 12h6" />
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
