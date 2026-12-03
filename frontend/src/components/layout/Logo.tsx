import { useId } from 'react';
import { cx } from '../ui/cx';
import './Logo.css';

/** Brand tooth outline on a 32 × 32 grid (also used by public/favicon.svg). */
const TOOTH_PATH =
  'M16 7.2C13.9 5.6 12.3 4.9 10.4 4.9C6.9 4.9 4.8 7.6 4.8 11.2C4.8 14.1 6.2 16.2 7.4 18.4C8.3 20.1 8.6 22.4 9 24.6C9.4 26.9 10.2 28.2 11.5 28.2C12.9 28.2 13.4 26.8 13.8 24.9L14.3 22.6C14.6 21.3 15.2 20.6 16 20.6C16.8 20.6 17.4 21.3 17.7 22.6L18.2 24.9C18.6 26.8 19.1 28.2 20.5 28.2C21.8 28.2 22.6 26.9 23 24.6C23.4 22.4 23.7 20.1 24.6 18.4C25.8 16.2 27.2 14.1 27.2 11.2C27.2 7.6 25.1 4.9 21.6 4.9C19.7 4.9 18.1 5.6 16 7.2Z';

export function LogoMark({ size = 22, className }: { size?: number; className?: string }) {
  const id = `lm${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  return (
    <svg className={cx('logo-mark', className)} width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}-g`} x1="5" y1="4" x2="27" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#5eead4" />
          <stop offset="0.55" stopColor="#38bdf8" />
          <stop offset="1" stopColor="#a78bfa" />
        </linearGradient>
      </defs>
      <path d={TOOTH_PATH} fill={`url(#${id}-g)`} />
      {/* enamel sheen */}
      <path d="M9.4 10.3c.5-1.9 2.2-2.9 4.3-2.2" fill="none" stroke="#fff" strokeOpacity="0.75" strokeWidth="1.5" strokeLinecap="round" />
      {/* pulp & nerve canals */}
      <path
        d="M16 11.6v3.6m0 0c-.9 1.6-1.6 4.1-2 7.3m2-7.3c.9 1.6 1.6 4.1 2 7.3"
        fill="none"
        stroke="#05201c"
        strokeOpacity="0.6"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
    </svg>
  );
}

export interface LogoProps {
  className?: string;
  onClick?: () => void;
}

/** Tooth mark + "DentAtlas" wordmark, linking to the top of the page. */
export default function Logo({ className, onClick }: LogoProps) {
  return (
    <a href="#acasa" className={cx('logo', className)} aria-label="DentAtlas — mergi la începutul paginii" onClick={onClick}>
      <span className="logo__badge">
        <LogoMark />
      </span>
      <span className="logo__word" aria-hidden="true">
        Dent<span className="logo__accent">Atlas</span>
      </span>
    </a>
  );
}
