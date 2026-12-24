import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { savedWallpaper, WALLPAPER } from './wallpaper-source';

const MIN_MS = 1800;
const MAX_ASSET_WAIT_MS = 5000;

const loadImage = (source: { src: string; srcSet?: string; sizes?: string }) =>
  new Promise<void>((resolve) => {
    const img = new Image();
    img.onload = img.onerror = () => resolve();
    // sizes and srcset go first so the browser never starts on the fallback src.
    if (source.sizes) img.sizes = source.sizes;
    if (source.srcSet) img.srcset = source.srcSet;
    img.src = source.src;
  });

interface Props {
  dataReady: boolean;
  avatarUrl?: string;
  onDone: () => void;
}

/** Progress tracks real work (data, fonts, images), paced so it never just flashes by. */
const BootScreen = ({ dataReady, avatarUrl, onDone }: Props) => {
  const [paced, setPaced] = useState(0);
  const [fonts, setFonts] = useState(false);
  const [images, setImages] = useState(false);

  useEffect(() => {
    const start = performance.now();
    const timer = setInterval(() => {
      const p = Math.min(1, (performance.now() - start) / MIN_MS);
      setPaced(p);
      if (p === 1) clearInterval(timer);
    }, 60);
    const giveUp = setTimeout(() => {
      setFonts(true);
      setImages(true);
    }, MAX_ASSET_WAIT_MS);
    document.fonts.ready.then(() => setFonts(true));
    return () => {
      clearInterval(timer);
      clearTimeout(giveUp);
    };
  }, []);

  useEffect(() => {
    if (!dataReady) return;
    let live = true;
    Promise.all([savedWallpaper() === 'cat' && loadImage(WALLPAPER), avatarUrl && loadImage({ src: avatarUrl })]).then(() => live && setImages(true));
    return () => {
      live = false;
    };
  }, [dataReady, avatarUrl]);

  const loaded = 0.1 + (dataReady ? 0.5 : 0) + (fonts ? 0.15 : 0) + (images ? 0.25 : 0);
  const progress = Math.min(paced, loaded);
  const done = progress >= 0.999;
  const step = !dataReady ? 'Loading portfolio' : !images || !fonts ? 'Loading assets' : 'Starting desktop';

  useEffect(() => {
    if (!done) return;
    const timer = setTimeout(onDone, 250);
    return () => clearTimeout(timer);
  }, [done, onDone]);

  const percent = Math.round(progress * 100);
  return (
    <motion.div className="os-boot" exit={{ opacity: 0 }} transition={{ duration: 0.5 }}>
      <img src="/logo.svg" alt="MeetUcup" width="112" height="112" />
      <div
        className="os-boot-bar"
        role="progressbar"
        aria-label="Starting up"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
      >
        <div style={{ transform: `scaleX(${progress})` }} />
      </div>
      <p>
        {step} <span>{percent}%</span>
      </p>
    </motion.div>
  );
};

export default BootScreen;
