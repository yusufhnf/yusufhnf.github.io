import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { conditionsOf, createScene } from './landscape';
import type { Weather } from './hooks';
import type { Phase } from './prayer';

const FRAME_MS = 1000 / 30;
/** Enough for a sharp picture without redrawing a full Retina screen. */
const MAX_PIXELS = 2_600_000;

const SceneCanvas = ({ phase, code, wind }: { phase: Phase; code: number; wind: number }) => {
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
      const scene = createScene(canvas, phase, conditionsOf(code, wind), calm);
      scene.draw(0);
      if (calm) return;
      // Browsers pause this by themselves while the tab is hidden.
      const began = performance.now();
      let last = began;
      const loop = (now: number) => {
        frame = requestAnimationFrame(loop);
        if (now - last < FRAME_MS - 4) return;
        last = now;
        scene.draw((now - began) / 1000);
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
  }, [phase, code, wind, calm]);

  return <canvas ref={ref} />;
};

/** Landscape showing the time of day and weather at the visitor's place. */
const LiveWallpaper = ({ phase, weather }: { phase: Phase; weather: Weather | null }) => {
  // Keep the last known sky while a new place is loading.
  const [shown, setShown] = useState(weather);
  if (weather && weather !== shown) setShown(weather);

  const code = shown?.code ?? 1;
  // Coarse steps, so small wind changes do not restart the scene.
  const wind = Math.round((shown?.wind ?? 6) / 10) * 10;
  const scene = `${phase}-${code}-${wind}`;

  return (
    <div className="os-wallpaper os-live" data-phase={phase} data-code={code} aria-hidden="true">
      <AnimatePresence initial={false}>
        <motion.div
          key={scene}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0.999 }}
          transition={{ duration: 1.8 }}
        >
          <SceneCanvas phase={phase} code={code} wind={wind} />
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export default LiveWallpaper;
