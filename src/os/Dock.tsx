import { useEffect, useRef } from 'react';
import { motion, useAnimationControls, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion';
import type { MotionValue } from 'framer-motion';
import AppIcon from './AppIcon';
import type { IconId } from './AppIcon';
import { useIsMobile, useMediaQuery } from './hooks';
import { APPS, PHONE_DOCK } from './windows';
import type { AppId } from './windows';

const SIZE = 52;
const MAX = 80;
const REACH = 130;

interface ItemProps {
  id: IconId;
  label: string;
  mouseX: MotionValue<number>;
  magnify: boolean;
  running?: boolean;
  onClick: () => void;
}

const DockItem = ({ id, label, mouseX, magnify, running, onClick }: ItemProps) => {
  const ref = useRef<HTMLButtonElement>(null);
  const target = useTransform(mouseX, (x) => {
    const box = ref.current?.getBoundingClientRect();
    if (!box || !Number.isFinite(x)) return SIZE;
    const distance = Math.min(REACH, Math.abs(x - (box.left + box.width / 2)));
    return SIZE + (MAX - SIZE) * Math.cos((distance / REACH) * (Math.PI / 2));
  });
  const size = useSpring(target, { mass: 0.1, stiffness: 170, damping: 14 });

  // Bounce on launch, however the app was opened.
  const bounce = useAnimationControls();
  const wasRunning = useRef(running);
  useEffect(() => {
    if (running && !wasRunning.current) {
      bounce.start({
        y: [0, -26, 0, -12, 0],
        transition: { duration: 0.75, times: [0, 0.28, 0.56, 0.78, 1], ease: ['easeOut', 'easeIn', 'easeOut', 'easeIn'] },
      });
    }
    wasRunning.current = running;
  }, [running, bounce]);

  return (
    <motion.button
      ref={ref}
      type="button"
      className="os-dock-item"
      data-dock={id}
      aria-label={running ? `${label}, open` : label}
      style={magnify ? { width: size, height: size } : undefined}
      whileTap={{ filter: 'brightness(0.75)' }}
      onClick={onClick}
    >
      <motion.span className="os-dock-icon" animate={bounce}>
        <AppIcon id={id} />
      </motion.span>
      <span className="os-tooltip" aria-hidden="true">{label}</span>
      {running && <i className="os-dot" />}
    </motion.button>
  );
};

interface Props {
  running: Set<AppId>;
  onOpen: (id: AppId) => void;
  onResume: () => void;
}

const Dock = ({ running, onOpen, onResume }: Props) => {
  const mouseX = useMotionValue(Infinity);
  const finePointer = useMediaQuery('(hover: hover) and (min-width: 768px)');
  const reducedMotion = useReducedMotion();
  const isMobile = useIsMobile();
  const magnify = finePointer && !reducedMotion;

  return (
    <motion.nav
      className="os-dock-wrap"
      aria-label="Dock"
      initial={{ y: 110 }}
      animate={{ y: 0 }}
      transition={{ type: 'spring', stiffness: 170, damping: 24, delay: 0.25 }}
    >
      <div
        className="os-dock"
        onMouseMove={(e) => mouseX.set(e.clientX)}
        onMouseLeave={() => mouseX.set(Infinity)}
      >
        {(isMobile ? PHONE_DOCK.map((id) => APPS.find((a) => a.id === id)!) : APPS).map((app) => (
          <DockItem
            key={app.id}
            id={app.id}
            label={app.label}
            mouseX={mouseX}
            magnify={magnify}
            running={running.has(app.id)}
            onClick={() => onOpen(app.id)}
          />
        ))}
        {!isMobile && (
          <>
            <span className="os-dock-sep" />
            <DockItem id="resume" label="Résumé" mouseX={mouseX} magnify={magnify} onClick={onResume} />
          </>
        )}
      </div>
    </motion.nav>
  );
};

export default Dock;
