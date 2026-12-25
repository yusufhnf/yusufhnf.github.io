import { createContext, useContext } from 'react';
import type { PortfolioData } from '../hooks/useData';

interface App {
  id: string;
  label: string;
  /** Used under home screen icons, where long names do not fit. */
  short?: string;
  title: string;
  w: number;
  h: number;
}

const defineApps = <const T extends string>(apps: (App & { id: T })[]) => apps;

export const APPS = defineApps([
  { id: 'home', label: 'Home', title: 'About MeetUcup', w: 640, h: 400 },
  { id: 'about', label: 'About', title: 'About Me', w: 720, h: 580 },
  { id: 'experience', label: 'Experience', title: 'Work Experience', w: 880, h: 580 },
  { id: 'education', label: 'Education', title: 'Education', w: 620, h: 440 },
  { id: 'tech-stack', label: 'Tech Stack', title: 'Tech Stack', w: 640, h: 480 },
  { id: 'portfolio', label: 'Portfolio', title: 'Finder', w: 980, h: 600 },
  { id: 'medium', label: 'Medium', title: 'Medium Articles', w: 740, h: 580 },
  { id: 'social', label: 'Social Media', short: 'Social', title: 'Social Media', w: 600, h: 500 },
  { id: 'contact', label: 'Contact', title: 'New Message', w: 700, h: 540 },
  { id: 'policies', label: 'Privacy Policies', short: 'Privacy', title: 'Privacy Policies', w: 520, h: 340 },
]);

export type AppId = (typeof APPS)[number]['id'];
/** Phones keep these four in the Dock; the rest sit on the home screen. */
export const PHONE_DOCK: AppId[] = ['home', 'portfolio', 'experience', 'contact'];
export type WinId = AppId | `project:${number}`;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Win extends Rect {
  id: WinId;
  z: number;
  minimized: boolean;
  zoomed: boolean;
}

export const MENUBAR_H = 30;
export const DOCK_SPACE = 92;
/** Room the widget column takes on the left of the desktop. */
const WIDGET_COL = 384;
export const MIN_W = 340;
export const MIN_H = 240;

export const appOf = (id: WinId): AppId => (id.startsWith('project:') ? 'portfolio' : (id as AppId));

const sizeOf = (id: WinId) => APPS.find((a) => a.id === id) ?? { w: 720, h: 600 };

const place = (id: WinId, openCount: number): Rect => {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const size = sizeOf(id);
  const w = Math.min(size.w, vw - 24);
  const h = Math.min(size.h, vh - MENUBAR_H - DOCK_SPACE - 16);
  // Keep the widgets visible whenever the window fits beside them.
  const left = vw - WIDGET_COL - 16 >= w ? WIDGET_COL : 12;
  const shift = (openCount % 6) * 26;
  // Home opens with the desktop, so it sits right to leave the wallpaper's cat in view.
  const x = id === 'home' ? vw : left + (vw - left - w) / 2 + shift;
  const y = MENUBAR_H + (vh - MENUBAR_H - DOCK_SPACE - h) / 2.4 + shift;
  return {
    x: Math.max(12, Math.min(x, vw - w - 12)),
    y: Math.max(MENUBAR_H + 8, Math.min(y, vh - DOCK_SPACE - h)),
    w,
    h,
  };
};

export type WinAction =
  | { type: 'open'; id: WinId }
  | { type: 'close' | 'focus' | 'minimize' | 'zoom'; id: WinId }
  | { type: 'rect'; id: WinId; rect: Rect }
  | { type: 'fit' }
  | { type: 'closeAll' };

export const winReducer = (wins: Win[], action: WinAction): Win[] => {
  const top = wins.reduce((max, w) => Math.max(max, w.z), 0) + 1;
  const patch = (id: WinId, change: (w: Win) => Partial<Win>) =>
    wins.map((w) => (w.id === id ? { ...w, ...change(w) } : w));

  switch (action.type) {
    case 'open':
      if (wins.some((w) => w.id === action.id)) return patch(action.id, () => ({ minimized: false, z: top }));
      return [
        ...wins,
        { id: action.id, ...place(action.id, wins.length), z: top, minimized: false, zoomed: false },
      ];
    case 'close':
      return wins.filter((w) => w.id !== action.id);
    case 'closeAll':
      return [];
    case 'focus':
      return patch(action.id, (w) => (w.z === top - 1 ? {} : { z: top }));
    case 'minimize':
      return patch(action.id, () => ({ minimized: true }));
    case 'zoom':
      return patch(action.id, (w) => ({ zoomed: !w.zoomed, z: top }));
    case 'rect':
      return patch(action.id, () => ({ ...action.rect, zoomed: false }));
    case 'fit':
      return wins.map((w) => ({
        ...w,
        x: Math.max(12, Math.min(w.x, window.innerWidth - Math.min(w.w, 160))),
        y: Math.max(MENUBAR_H, Math.min(w.y, window.innerHeight - DOCK_SPACE)),
      }));
  }
};

export const topWindow = (wins: Win[]) =>
  wins.filter((w) => !w.minimized).reduce<Win | undefined>((a, b) => (!a || b.z > a.z ? b : a), undefined);

export interface OS {
  data: PortfolioData;
  open: (id: WinId) => void;
}

export const OSContext = createContext<OS | null>(null);

export const useOS = () => {
  const os = useContext(OSContext);
  if (!os) throw new Error('useOS must be used inside the desktop');
  return os;
};
