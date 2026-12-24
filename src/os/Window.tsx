import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import { animate, motion, useMotionValue, useReducedMotion } from 'framer-motion';
import { genieFrame } from './genie';
import type { Box } from './genie';
import { appOf, DOCK_SPACE, MENUBAR_H, MIN_H, MIN_W } from './windows';
import type { Rect, Win, WinAction } from './windows';
import { useIsMobile } from './hooks';

const EDGES = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'] as const;

const ZOOM_MS = 320;
const GENIE_S = 0.52;

/** Projects grow out of the Finder item that opened them; apps pop in place. */
const openingPose = (win: Win, isMobile: boolean) => {
  const item = win.id.startsWith('project:') && !isMobile && document.querySelector('[data-item][aria-pressed="true"] img');
  if (!item) return { opacity: 0, scale: 0.86, x: 0, y: isMobile ? 40 : 0 };
  const from = item.getBoundingClientRect();
  return {
    opacity: 0,
    scale: from.width / win.w,
    x: from.left + from.width / 2 - (win.x + win.w / 2),
    y: from.top + from.height / 2 - (win.y + win.h / 2),
  };
};

/** The Dock icon a window minimizes to, kept on screen if the Dock is scrolled. */
const dockTarget = (id: Win['id']): Box => {
  const icon = document.querySelector(`[data-dock="${appOf(id)}"]`)?.getBoundingClientRect();
  if (!icon) return { left: window.innerWidth / 2 - 26, top: window.innerHeight - 60, width: 52, height: 52 };
  return {
    left: Math.max(8, Math.min(icon.left, window.innerWidth - icon.width - 8)),
    top: icon.top,
    width: icon.width,
    height: icon.height,
  };
};

interface Props {
  win: Win;
  title: string;
  active: boolean;
  dispatch: (action: WinAction) => void;
  children: ReactNode;
}

const Window = ({ win, title, active, dispatch, children }: Props) => {
  const ref = useRef<HTMLDivElement>(null);
  const shell = useRef<HTMLDivElement>(null);
  const isMobile = useIsMobile();
  const reducedMotion = useReducedMotion();
  const { id, minimized, zoomed } = win;
  const [opening] = useState(() => openingPose(win, isMobile));

  // 0 is a normal window, 1 is inside the Dock. Reversing midway just works.
  const genie = useMotionValue(0);
  useEffect(() => {
    const outer = ref.current;
    const el = shell.current;
    const target = minimized ? 1 : 0;
    if (!outer || !el || genie.get() === target) return;
    outer.style.visibility = 'visible';
    const box: Box = {
      left: outer.offsetLeft,
      top: outer.offsetTop,
      width: outer.offsetWidth,
      height: outer.offsetHeight,
    };
    const icon = dockTarget(id);
    const run = animate(genie, target, {
      duration: reducedMotion ? 0 : GENIE_S,
      ease: 'linear', // genieFrame does its own easing
      onUpdate: (t) => Object.assign(el.style, genieFrame(box, icon, t)),
      onComplete: () => {
        if (minimized) outer.style.visibility = 'hidden';
        else Object.assign(el.style, { transform: '', clipPath: '', opacity: '' });
      },
    });
    return () => run.stop();
  }, [minimized, id, genie, reducedMotion]);

  // Glide between normal and zoomed size, but never while dragging or resizing.
  const wasZoomed = useRef(zoomed);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || wasZoomed.current === zoomed) return;
    wasZoomed.current = zoomed;
    if (reducedMotion) return;
    el.style.transition = ['left', 'top', 'width', 'height']
      .map((p) => `${p} ${ZOOM_MS}ms cubic-bezier(0.3, 0.9, 0.3, 1)`)
      .join(', ');
    const timer = setTimeout(() => (el.style.transition = ''), ZOOM_MS);
    return () => {
      clearTimeout(timer);
      el.style.transition = '';
    };
  }, [zoomed, reducedMotion]);

  useEffect(() => {
    if (active && !ref.current?.contains(document.activeElement)) ref.current?.focus({ preventScroll: true });
  }, [active]);

  const track = (e: ReactPointerEvent<HTMLElement>, toRect: (dx: number, dy: number) => Rect) => {
    const el = e.currentTarget;
    const { clientX, clientY, pointerId } = e;
    el.setPointerCapture(pointerId);
    const move = (ev: PointerEvent) =>
      dispatch({ type: 'rect', id, rect: toRect(ev.clientX - clientX, ev.clientY - clientY) });
    const end = () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', end);
      el.removeEventListener('pointercancel', end);
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  };

  const startDrag = (e: ReactPointerEvent<HTMLElement>) => {
    if (isMobile || zoomed || e.button !== 0 || (e.target as Element).closest('button')) return;
    const { x, y, w, h } = win;
    track(e, (dx, dy) => ({
      x: Math.max(80 - w, Math.min(x + dx, window.innerWidth - 80)),
      y: Math.max(MENUBAR_H, Math.min(y + dy, window.innerHeight - 60)),
      w,
      h,
    }));
  };

  const startResize = (e: ReactPointerEvent<HTMLElement>, edge: string) => {
    if (e.button !== 0) return;
    const { x, y, w, h } = win;
    track(e, (dx, dy) => {
      const width = Math.max(MIN_W, edge.includes('e') ? w + dx : edge.includes('w') ? w - dx : w);
      const maxH = edge.includes('n') ? y + h - MENUBAR_H : Infinity;
      const height = Math.min(maxH, Math.max(MIN_H, edge.includes('s') ? h + dy : edge.includes('n') ? h - dy : h));
      return {
        x: edge.includes('w') ? x + w - width : x,
        y: edge.includes('n') ? y + h - height : y,
        w: width,
        h: height,
      };
    });
  };

  const frame = zoomed
    ? { left: 8, top: MENUBAR_H + 6, width: 'calc(100% - 16px)', height: `calc(100% - ${MENUBAR_H + DOCK_SPACE}px)` }
    : { left: win.x, top: win.y, width: win.w, height: win.h };

  return (
    <motion.div
      ref={ref}
      className="os-window"
      data-active={active}
      role="dialog"
      aria-label={title}
      tabIndex={-1}
      inert={minimized}
      style={{ ...frame, zIndex: win.z }}
      initial={opening}
      animate={{ x: 0, y: 0, opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.16, ease: 'easeOut' } }}
      transition={{ type: 'spring', stiffness: 380, damping: 32, opacity: { duration: 0.16 } }}
      onPointerDownCapture={() => dispatch({ type: 'focus', id })}
    >
      <div ref={shell} className="os-window-shell">
        <header
          className="os-titlebar"
          onPointerDown={startDrag}
          onDoubleClick={(e) => {
            if (!isMobile && !(e.target as Element).closest('button')) dispatch({ type: 'zoom', id });
          }}
        >
          <div className="os-lights">
            <button aria-label={`Close ${title}`} onClick={() => dispatch({ type: 'close', id })}>
              <svg viewBox="0 0 12 12"><path d="M3.500 3.500l5 5M8.500 3.500l-5 5" /></svg>
            </button>
            <button aria-label={`Minimize ${title}`} onClick={() => dispatch({ type: 'minimize', id })}>
              <svg viewBox="0 0 12 12"><path d="M2.500 6h7" /></svg>
            </button>
            <button
              aria-label={`${zoomed ? 'Restore' : 'Zoom'} ${title}`}
              onClick={() => dispatch({ type: 'zoom', id })}
            >
              <svg viewBox="0 0 12 12"><path d="M6 2.500v7M2.500 6h7" /></svg>
            </button>
          </div>
          <h2>{title}</h2>
        </header>
        <div className="os-window-body">{children}</div>
        {!isMobile &&
          !zoomed &&
          EDGES.map((edge) => (
            <div key={edge} className={`os-resize os-resize-${edge}`} onPointerDown={(e) => startResize(e, edge)} />
          ))}
      </div>
    </motion.div>
  );
};

export default Window;
