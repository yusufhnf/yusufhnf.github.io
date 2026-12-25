import AppIcon from './AppIcon';
import { APPS, PHONE_DOCK } from './windows';
import type { AppId } from './windows';

interface Props {
  running: Set<AppId>;
  onOpen: (id: AppId) => void;
  onResume: () => void;
}

/** Phones only: the apps that are not in the Dock, laid out as on an iPhone. */
const HomeScreen = ({ running, onOpen, onResume }: Props) => (
  <nav className="os-home" aria-label="Apps">
    {APPS.filter((app) => !PHONE_DOCK.includes(app.id)).map((app) => (
      <button
        key={app.id}
        type="button"
        data-dock={app.id}
        aria-label={running.has(app.id) ? `${app.label}, open` : app.label}
        onClick={() => onOpen(app.id)}
      >
        <AppIcon id={app.id} />
        <span>{app.short ?? app.label}</span>
      </button>
    ))}
    <button type="button" data-dock="resume" onClick={onResume}>
      <AppIcon id="resume" />
      <span>Résumé</span>
    </button>
  </nav>
);

export default HomeScreen;
