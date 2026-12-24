import { useEffect, useRef } from 'react';
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import { motion } from 'framer-motion';
import { appOf, DOCK_SPACE, MENUBAR_H, MIN_H, MIN_W } from './windows';
import type { Rect, Win, WinAction } from './windows';
import { useIsMobile } from './hooks';

const EDGES = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'] as const;

interface Props {
  win: Win;
  title: string;
  active: boolean;
  dispatch: (action: WinAction) => void;
  children: ReactNode;
}

const Window = ({ win, title, active, dispatch, children }: Props) => {
  const ref = useRef<HTMLDivElement>(null);
  const isMobile = useIsMobile();
  const { id } = win;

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
    if (isMobile || win.zoomed || e.button !== 0 || (e.target as Element).closest('button')) return;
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

  // Minimising shrinks the window into its Dock icon.
  const intoDock = () => {
    const icon = document.querySelector(`[data-dock="${appOf(id)}"]`)?.getBoundingClientRect();
    const box = ref.current?.getBoundingClientRect();
    if (!icon || !box) return { x: 0, y: 200 };
    return {
      x: icon.left + icon.width / 2 - (box.left + box.width / 2),
      y: icon.top + icon.height / 2 - (box.top + box.height / 2),
    };
  };

  const frame = win.zoomed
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
      inert={win.minimized}
      style={{ ...frame, zIndex: win.z }}
      initial={{ opacity: 0, scale: 0.92 }}
      animate={
        win.minimized
          ? { ...intoDock(), opacity: 0, scale: 0.08, transitionEnd: { visibility: 'hidden' } }
          : { x: 0, y: 0, opacity: 1, scale: 1, visibility: 'visible' }
      }
      exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.14 } }}
      transition={{ duration: 0.28, ease: [0.3, 0.8, 0.3, 1] }}
      onPointerDownCapture={() => dispatch({ type: 'focus', id })}
    >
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
            aria-label={`${win.zoomed ? 'Restore' : 'Zoom'} ${title}`}
            onClick={() => dispatch({ type: 'zoom', id })}
          >
            <svg viewBox="0 0 12 12"><path d="M6 2.500v7M2.500 6h7" /></svg>
          </button>
        </div>
        <h2>{title}</h2>
      </header>
      <div className="os-window-body">{children}</div>
      {!isMobile &&
        !win.zoomed &&
        EDGES.map((edge) => (
          <div key={edge} className={`os-resize os-resize-${edge}`} onPointerDown={(e) => startResize(e, edge)} />
        ))}
    </motion.div>
  );
};

export default Window;
