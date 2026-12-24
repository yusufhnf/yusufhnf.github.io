import type { ReactNode } from 'react';
import { LogoPaths } from './LogoMark';
import type { AppId } from './windows';

export type IconId = AppId | 'resume';

const stroke = { fill: 'none', stroke: '#fff', strokeWidth: 3, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

const ICONS: Record<IconId, { from: string; to: string; glyph: ReactNode }> = {
  home: {
    from: '#0B1F4B',
    to: '#0B1F4B',
    // The logo's own placement, scaled from its 1024 canvas to this 64 one.
    glyph: (
      <g transform="scale(0.0625) translate(125.1 233.8) scale(5.3)">
        <LogoPaths />
      </g>
    ),
  },
  about: {
    from: '#f6d9b0',
    to: '#d99a5b',
    glyph: (
      <>
        <circle cx="32" cy="25" r="9" fill="#6b3f1d" />
        <path d="M14 52c1-13 9-17 18-17s17 4 18 17z" fill="#6b3f1d" />
      </>
    ),
  },
  experience: {
    from: '#ffb347',
    to: '#f0701f',
    glyph: (
      <>
        <rect x="12" y="23" width="40" height="27" rx="5" fill="#fff" />
        <path d="M25 23v-4a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v4" {...stroke} />
        <path d="M12 34h40" stroke="#f0701f" strokeWidth="2.5" />
        <rect x="28" y="31" width="8" height="7" rx="2" fill="#f0701f" />
      </>
    ),
  },
  education: {
    from: '#54d18a',
    to: '#1c9a5b',
    glyph: (
      <>
        <path d="M32 16 8 27l24 11 24-11z" fill="#fff" />
        <path d="M18 35v9c4 6 24 6 28 0v-9l-14 6.500z" fill="#fff" opacity=".85" />
        <path d="M53 29v13" {...stroke} />
      </>
    ),
  },
  'tech-stack': {
    from: '#3a3d45',
    to: '#15171c',
    glyph: (
      <>
        <path d="M15 21l10 10-10 10" {...stroke} stroke="#5ee68a" strokeWidth={4} />
        <path d="M31 43h17" {...stroke} strokeWidth={4} />
      </>
    ),
  },
  portfolio: {
    from: '#e9f5ff',
    to: '#b9dcfa',
    glyph: (
      <>
        <path d="M9 20a4 4 0 0 1 4-4h12l5 5h21a4 4 0 0 1 4 4v8H9z" fill="#2589e0" />
        <rect x="9" y="25" width="46" height="25" rx="4" fill="#4fb0f7" />
      </>
    ),
  },
  medium: {
    from: '#ffffff',
    to: '#dfe1e5',
    glyph: (
      <g fill="#121212">
        <circle cx="21" cy="32" r="11" />
        <ellipse cx="40" cy="32" rx="5.500" ry="10.500" />
        <ellipse cx="51" cy="32" rx="2" ry="9.500" />
      </g>
    ),
  },
  social: {
    from: '#ff7eb6',
    to: '#d6306f',
    glyph: (
      <>
        <path d="M17 13h30a7 7 0 0 1 7 7v18a7 7 0 0 1-7 7H33l-10 9v-9h-6a7 7 0 0 1-7-7V20a7 7 0 0 1 7-7z" fill="#fff" />
        <path d="M32 39c-6-4-10-7.5-10-12a5.5 5.5 0 0 1 10-3 5.5 5.5 0 0 1 10 3c0 4.5-4 8-10 12z" fill="#d6306f" />
      </>
    ),
  },
  contact: {
    from: '#5cc3ff',
    to: '#1470e6',
    glyph: (
      <>
        <rect x="10" y="18" width="44" height="29" rx="5" fill="#fff" />
        <path d="M12 21l20 15 20-15" fill="none" stroke="#1470e6" strokeWidth="3" strokeLinejoin="round" />
      </>
    ),
  },
  policies: {
    from: '#a5b0c0',
    to: '#5e6b7e',
    glyph: (
      <>
        <path d="M32 12l17 6v13c0 11-8 18-17 21-9-3-17-10-17-21V18z" fill="#fff" />
        <path d="M24 32l6 6 11-12" fill="none" stroke="#5e6b7e" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
  },
  resume: {
    from: '#ff8076',
    to: '#d63a3a',
    glyph: (
      <>
        <path d="M18 11h19l10 10v32H18z" fill="#fff" />
        <path d="M37 11v10h10z" fill="#f3b7b3" />
        <path d="M24 29h16M24 36h16M24 43h10" stroke="#d63a3a" strokeWidth="2.500" strokeLinecap="round" />
      </>
    ),
  },
};

const AppIcon = ({ id }: { id: IconId }) => {
  const { from, to, glyph } = ICONS[id];
  return (
    <svg viewBox="0 0 64 64" className="os-appicon" aria-hidden="true">
      <defs>
        <linearGradient id={`icon-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={from} />
          <stop offset="1" stopColor={to} />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="62" height="62" rx="15" fill={`url(#icon-${id})`} />
      <rect x="1.500" y="1.500" width="61" height="61" rx="14.500" fill="none" stroke="#fff" strokeOpacity=".28" />
      {glyph}
    </svg>
  );
};

export default AppIcon;
