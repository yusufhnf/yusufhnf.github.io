import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Moon, Sun } from 'lucide-react';
import LogoMark from './LogoMark';
import { useNow } from './hooks';

export interface MenuItem {
  label: string;
  onSelect: () => void;
  disabled?: boolean;
}

export interface Menu {
  id: string;
  label: string;
  logo?: boolean;
  /** `null` draws a separator. */
  items: (MenuItem | null)[];
}

interface Props {
  appName: string;
  menus: Menu[];
  timezone: string;
  dark: boolean;
  onToggleTheme: () => void;
}

const MenuBar = ({ appName, menus, timezone, dark, onToggleTheme }: Props) => {
  const now = useNow(1000);
  const [openId, setOpenId] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openId) return;
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpenId(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpenId(null);
      ref.current?.querySelector<HTMLElement>(`[data-menu="${openId}"]`)?.focus();
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [openId]);

  return (
    <motion.header
      className="os-menubar"
      initial={{ y: -34 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.45, delay: 0.15, ease: [0.3, 0.9, 0.3, 1] }}
    >
      <div className="os-menus" ref={ref}>
        {menus.map((menu, i) => (
          <div key={menu.id} className="os-menu">
            <button
              type="button"
              data-menu={menu.id}
              aria-label={menu.label}
              aria-expanded={openId === menu.id}
              onClick={() => setOpenId(openId === menu.id ? null : menu.id)}
              onPointerEnter={() => openId && setOpenId(menu.id)}
            >
              {menu.logo ? <LogoMark className="os-logo" viewBox="10 13 126 79" /> : menu.label}
            </button>
            {i === 0 && <strong className="os-appname">{appName}</strong>}
            {/* Menus appear at once and fade away, as on macOS. */}
            <AnimatePresence>
            {openId === menu.id && (
              <motion.ul className="os-menu-pop" exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
                {menu.items.map((item, k) =>
                  item ? (
                    <li key={item.label}>
                      <button
                        type="button"
                        disabled={item.disabled}
                        onClick={() => {
                          setOpenId(null);
                          item.onSelect();
                        }}
                      >
                        {item.label}
                      </button>
                    </li>
                  ) : (
                    <li key={`sep-${k}`} role="separator" />
                  ),
                )}
              </motion.ul>
            )}
            </AnimatePresence>
          </div>
        ))}
      </div>
      <div className="os-status">
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={dark ? 'Switch to light appearance' : 'Switch to dark appearance'}
        >
          {dark ? <Sun size={15} /> : <Moon size={15} />}
        </button>
        <time dateTime={now.toISOString()}>
          <span className="os-date">
            {now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: timezone })}
          </span>
          {now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: timezone })}
        </time>
      </div>
    </motion.header>
  );
};

export default MenuBar;
