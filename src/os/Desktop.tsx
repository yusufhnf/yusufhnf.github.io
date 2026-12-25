import { memo, useCallback, useEffect, useMemo, useReducer, useState } from 'react';
import { flushSync } from 'react-dom';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import { useData } from '../hooks/useData';
import type { PortfolioData } from '../hooks/useData';
import BootScreen from './BootScreen';
import Dock from './Dock';
import HomeScreen from './HomeScreen';
import MenuBar from './MenuBar';
import type { Menu } from './MenuBar';
import LiveWallpaper from './LiveWallpaper';
import Wallpaper from './Wallpaper';
import { saveWallpaper, savedWallpaper } from './wallpaper-source';
import Widgets from './Widgets';
import Window from './Window';
import { useIsMobile, useNow, usePlace, useWeather } from './hooks';
import { getOrbit, getPhase, getPrayerDay } from './prayer';
import { APPS, appOf, OSContext, topWindow, winReducer } from './windows';
import type { WinId } from './windows';
import { AboutApp, EducationApp, ExperienceApp, HomeApp, PoliciesApp, TechStackApp } from './apps/ProfileApps';
import FinderApp from './apps/FinderApp';
import ProjectApp from './apps/ProjectApp';
import MediumApp from './apps/MediumApp';
import SocialApp from './apps/SocialApp';
import ContactApp from './apps/ContactApp';
import './os.css';

const AppContent = memo(({ id }: { id: WinId }) => {
  if (id.startsWith('project:')) return <ProjectApp projectId={Number(id.slice(8))} />;
  switch (id) {
    case 'home': return <HomeApp />;
    case 'about': return <AboutApp />;
    case 'experience': return <ExperienceApp />;
    case 'education': return <EducationApp />;
    case 'tech-stack': return <TechStackApp />;
    case 'portfolio': return <FinderApp />;
    case 'medium': return <MediumApp />;
    case 'social': return <SocialApp />;
    case 'contact': return <ContactApp />;
    case 'policies': return <PoliciesApp />;
  }
});

const titleOf = (id: WinId, data: PortfolioData) =>
  APPS.find((a) => a.id === id)?.title ?? data.projects.find((p) => `project:${p.id}` === id)?.title ?? 'Project';

const THEME_KEY = 'meetucup-theme';

const useTheme = () => {
  const [dark, setDark] = useState(() => {
    const saved = localStorage.getItem(THEME_KEY);
    return saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
  });
  const toggle = () => {
    localStorage.setItem(THEME_KEY, dark ? 'light' : 'dark');
    // Crossfade the whole desktop between appearances where supported.
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (calm || !document.startViewTransition) return setDark(!dark);
    document.startViewTransition(() => flushSync(() => setDark(!dark)));
  };
  return { dark, toggle };
};

const Workspace = ({ data, dark, onToggleTheme, onRestart }: {
  data: PortfolioData;
  dark: boolean;
  onToggleTheme: () => void;
  onRestart: () => void;
}) => {
  const isMobile = useIsMobile();
  const { pathname } = useLocation();
  const [wins, dispatch] = useReducer(winReducer, []);
  const now = useNow(15000);
  const [wallpaper, setWallpaper] = useState(savedWallpaper);
  const { place, locating, error: locateError, locate } = usePlace();
  const { weather, failed: weatherFailed } = useWeather(place);
  const prayer = useMemo(() => getPrayerDay(place, now), [place, now]);
  const phase = getPhase(prayer, now);

  const open = useCallback((id: WinId) => dispatch({ type: 'open', id }), []);
  const os = useMemo(() => ({ data, open }), [data, open]);

  // Desktop greets with Home; phones start on the widgets. /projects links open Finder.
  useEffect(() => {
    if (pathname === '/projects') open('portfolio');
    else if (!window.matchMedia('(max-width: 767px)').matches) open('home');
  }, [pathname, open]);

  useEffect(() => {
    const fit = () => dispatch({ type: 'fit' });
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);

  const top = topWindow(wins);
  const running = useMemo(() => new Set(wins.map((w) => appOf(w.id))), [wins]);
  const openResume = () => window.open(data.personal.resumeUrl, '_blank', 'noopener,noreferrer');

  const menus: Menu[] = [
    {
      id: 'logo',
      label: 'MeetUcup menu',
      logo: true,
      items: [
        { label: 'About MeetUcup', onSelect: () => open('home') },
        { label: 'Open Résumé', onSelect: openResume },
        null,
        {
          label: wallpaper === 'live' ? 'Use Space Cat Wallpaper' : 'Use Live Weather Wallpaper',
          onSelect: () => {
            const next = wallpaper === 'live' ? 'cat' : 'live';
            saveWallpaper(next);
            setWallpaper(next);
          },
        },
        null,
        { label: 'Privacy Policies', onSelect: () => open('policies') },
        null,
        { label: 'Restart…', onSelect: onRestart },
      ],
    },
    { id: 'go', label: 'Go', items: APPS.map((a) => ({ label: a.label, onSelect: () => open(a.id) })) },
    {
      id: 'window',
      label: 'Window',
      items: [
        { label: 'Minimize', disabled: !top, onSelect: () => top && dispatch({ type: 'minimize', id: top.id }) },
        { label: 'Zoom', disabled: !top || isMobile, onSelect: () => top && dispatch({ type: 'zoom', id: top.id }) },
        { label: 'Close', disabled: !top, onSelect: () => top && dispatch({ type: 'close', id: top.id }) },
        null,
        { label: 'Close All', disabled: !wins.length, onSelect: () => dispatch({ type: 'closeAll' }) },
      ],
    },
  ];

  return (
    <OSContext.Provider value={os}>
      {wallpaper === 'live' ? <LiveWallpaper phase={phase} orbit={getOrbit(prayer, now, phase)} weather={weather} /> : <Wallpaper />}
      <MenuBar
        appName={top ? APPS.find((a) => a.id === appOf(top.id))!.label : 'MeetUcup'}
        menus={menus}
        timezone={place.timezone}
        dark={dark}
        onToggleTheme={onToggleTheme}
      />
      <main className="os-desktop">
        <button type="button" className="os-widget os-hello" onClick={() => open('home')}>
          <img src={data.branding.avatarUrl} alt="" />
          <span>
            <strong>{data.personal.name}</strong>
            {data.personal.title}
          </span>
        </button>
        <Widgets
          place={place}
          locating={locating}
          onLocate={locate}
          locateError={locateError}
          weather={weather}
          weatherFailed={weatherFailed}
          prayer={prayer}
          now={now}
        />
        {isMobile && <HomeScreen running={running} onOpen={open} onResume={openResume} />}
      </main>
      <div className="os-windows">
        <AnimatePresence>
          {wins.map((win) => (
            <Window
              key={win.id}
              win={win}
              title={titleOf(win.id, data)}
              active={win.id === top?.id}
              dispatch={dispatch}
            >
              <AppContent id={win.id} />
            </Window>
          ))}
        </AnimatePresence>
      </div>
      <Dock running={running} onOpen={open} onResume={openResume} />
    </OSContext.Provider>
  );
};

const Desktop = () => {
  const { data, loading, error } = useData();
  const [booting, setBooting] = useState(true);
  const { dark, toggle } = useTheme();
  const finishBoot = useCallback(() => setBooting(false), []);

  return (
    <MotionConfig reducedMotion="user">
      <div className="os" data-theme={dark ? 'dark' : 'light'}>
        {!booting && data && (
          <Workspace data={data} dark={dark} onToggleTheme={toggle} onRestart={() => setBooting(true)} />
        )}
        {!booting && !data && (
          <div className="os-crash" role="alert">
            <h1>The portfolio could not start</h1>
            <p>{error ?? 'Portfolio data is unavailable.'}</p>
            <button type="button" className="os-btn os-btn-primary" onClick={() => window.location.reload()}>
              Try again
            </button>
          </div>
        )}
        <AnimatePresence>
          {booting && (
            <BootScreen key="boot" dataReady={!loading} avatarUrl={data?.branding.avatarUrl} onDone={finishBoot} />
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
};

export default Desktop;
