import type { SVGProps } from 'react';

/** The mark from public/logo.svg, without its background. */
export const LogoPaths = () => (
  <>
    <path d="M20 14V52A30 30 0 0 0 80 52V14" fill="none" stroke="#ffffff" strokeWidth="18" />
    <path d="M97 20H115L135 43L115 66H97L117 43Z" fill="#7FA6FF" />
  </>
);

const LogoMark = (props: SVGProps<SVGSVGElement>) => (
  <svg aria-hidden="true" {...props}>
    <LogoPaths />
  </svg>
);

export default LogoMark;
