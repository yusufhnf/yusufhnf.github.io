import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { conditionsOf, createScene } from './landscape';
import { createRoom } from './room';
import type { Weather } from './hooks';
import type { Phase } from './prayer';

const FRAME_MS = 1000 / 30;
/** Enough for a sharp picture without redrawing a full Retina screen. */
const MAX_PIXELS = 2_600_000;

/** Shared by all scenes, so clouds and screens carry on when one replaces another. */
const began = performance.now();

interface SceneProps {
  phase: Phase;
  orbit: number;
  code: number;
  wind: number;
}

const SceneCanvas = ({ phase, orbit, code, wind }: SceneProps) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const calm = useReducedMotion() ?? false;

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let frame = 0;
    let resizing: ReturnType<typeof setTimeout>;

    const start = () => {
      cancelAnimationFrame(frame);
      const { innerWidth: w, innerHeight: h, devicePixelRatio } = window;
      const scale = Math.min(devicePixelRatio, Math.sqrt(MAX_PIXELS / (w * h)));
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      const out = canvas.getContext('2d')!;
      const sky = conditionsOf(code, wind);
      const room = createRoom(out, canvas.width, canvas.height, scale, phase, sky);
      const view = createScene(out, canvas.width, room.viewHeight, phase, orbit, sky, calm);
      const draw = (t: number) => {
        view.draw(t);
        room.draw(t);
      };
      if (calm) {
        draw(0);
        return;
      }
      draw((performance.now() - began) / 1000);
      // Browsers pause this by themselves while the tab is hidden.
      let last = performance.now();
      const loop = (now: number) => {
        frame = requestAnimationFrame(loop);
        if (now - last < FRAME_MS - 4) return;
        last = now;
        draw((now - began) / 1000);
      };
      frame = requestAnimationFrame(loop);
    };
    const onResize = () => {
      clearTimeout(resizing);
      resizing = setTimeout(start, 150);
    };

    start();
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(resizing);
      window.removeEventListener('resize', onResize);
    };
  }, [phase, orbit, code, wind, calm]);

  return <canvas ref={ref} />;
};

/** A developer's desk by a window that shows the time of day and weather at the visitor's place. */
const LiveWallpaper = ({ phase, orbit, weather }: { phase: Phase; orbit: number; weather: Weather | null }) => {
  // Keep the last known sky while a new place is loading.
  const [shown, setShown] = useState(weather);
  if (weather && weather !== shown) setShown(weather);

  const code = shown?.code ?? 1;
  // Coarse steps, so small wind changes do not restart the scene.
  const wind = Math.round((shown?.wind ?? 6) / 10) * 10;
  // The sun and moon move about every quarter of an hour.
  const step = Math.round(orbit * 48) / 48;
  const scene = `${phase}-${step}-${code}-${wind}`;

  return (
    <div className="os-wallpaper os-live" data-phase={phase} data-code={code} data-orbit={step.toFixed(2)} aria-hidden="true">
      <AnimatePresence initial={false}>
        <motion.div
          key={scene}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0.999 }}
          transition={{ duration: 1.8 }}
        >
          <SceneCanvas phase={phase} orbit={step} code={code} wind={wind} />
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export default LiveWallpaper;
