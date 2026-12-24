const clamp = (n: number) => Math.max(0, Math.min(1, n));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);

/** How finely the funnel's curved sides are drawn. */
const SLICES = 18;

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * One frame of the macOS "genie" effect, `t` running from 0 (window) to 1 (in
 * the Dock). The sides first bend into a funnel ending at the Dock icon, then
 * the window is squeezed down through it. Origin must be the top-left corner.
 */
export const genieFrame = (win: Box, icon: Box, t: number) => {
  const end = icon.top + icon.height / 2;
  const span = Math.max(1, end - win.top);
  const bend = smooth(clamp(t / 0.45));
  const top = lerp(win.top, end, smooth(clamp((t - 0.25) / 0.75)));
  const bottom = Math.max(top + 1, lerp(win.top + win.height, end, smooth(clamp(t / 0.45))));

  const sides = (y: number) => {
    const pull = bend * smooth(clamp((y - win.top) / span));
    return {
      left: lerp(win.left, icon.left, pull),
      right: lerp(win.left + win.width, icon.left + icon.width, pull),
    };
  };

  const widest = sides(top);
  const scaleX = (widest.right - widest.left) / win.width;
  const scaleY = (bottom - top) / win.height;

  const leftEdge: string[] = [];
  const rightEdge: string[] = [];
  for (let i = 0; i <= SLICES; i++) {
    const y = lerp(top, bottom, i / SLICES);
    const { left, right } = sides(y);
    const py = ((i / SLICES) * win.height).toFixed(1);
    leftEdge.unshift(`${((left - widest.left) / scaleX).toFixed(1)}px ${py}px`);
    rightEdge.push(`${((right - widest.left) / scaleX).toFixed(1)}px ${py}px`);
  }

  return {
    transform: `translate(${widest.left - win.left}px, ${top - win.top}px) scale(${scaleX}, ${scaleY})`,
    clipPath: `polygon(${[...rightEdge, ...leftEdge].join(', ')})`,
    opacity: String(1 - clamp((t - 0.88) / 0.12)),
  };
};
