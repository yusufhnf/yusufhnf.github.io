import { memo } from 'react';
import type { Phase } from './prayer';

const STARS = Array.from({ length: 70 }, (_, i) => ({
  x: (i * 397) % 1600,
  y: (i * 211) % 520,
  r: 0.7 + ((i * 7) % 10) / 9,
}));

/** Volcano-and-sea landscape whose light follows the visitor's time of day. */
const Wallpaper = memo(({ phase }: { phase: Phase }) => (
  <svg className="os-wallpaper" data-phase={phase} viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs>
      <linearGradient id="wp-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" className="wp-s1" />
        <stop offset="0.5" className="wp-s2" />
        <stop offset="0.78" className="wp-s3" />
      </linearGradient>
      <linearGradient id="wp-haze" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" className="wp-s3" stopOpacity="0" />
        <stop offset="1" className="wp-s3" stopOpacity="0.55" />
      </linearGradient>
      <radialGradient id="wp-glow">
        <stop offset="0" className="wp-sun" stopOpacity="0.6" />
        <stop offset="1" className="wp-sun" stopOpacity="0" />
      </radialGradient>
    </defs>
    <rect width="1600" height="1000" fill="url(#wp-sky)" />
    <g className="wp-stars">
      {STARS.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" />
      ))}
    </g>
    <g className="wp-orb">
      <circle cx="1130" cy="0" r="330" fill="url(#wp-glow)" />
      <circle cx="1130" cy="0" r="52" className="wp-disc" />
    </g>
    <path className="wp-far" d="M0 690 C160 660 250 640 360 590 C470 540 560 420 640 352 C656 340 668 350 684 346 C700 342 712 338 726 352 C810 430 890 550 1010 600 C1120 646 1180 600 1270 548 C1310 526 1330 530 1366 552 C1450 604 1520 640 1600 652 V1000 H0Z" />
    <rect y="480" width="1600" height="300" fill="url(#wp-haze)" />
    <path className="wp-mid" d="M0 640 C110 600 190 612 300 668 C420 728 520 716 660 700 C820 682 920 742 1080 726 C1240 710 1330 640 1450 636 C1520 634 1560 650 1600 662 V1000 H0Z" />
    <path className="wp-near" d="M0 742 C150 716 270 766 420 792 C600 822 760 772 930 792 C1110 814 1250 772 1390 752 C1480 740 1550 748 1600 756 V1000 H0Z" />
    <path className="wp-front" d="M0 862 C200 822 360 872 560 884 C800 898 960 852 1180 866 C1360 878 1480 856 1600 838 V1000 H0Z" />
  </svg>
));

export default Wallpaper;
