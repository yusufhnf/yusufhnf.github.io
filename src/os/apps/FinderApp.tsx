import { useMemo, useState } from 'react';
import type { KeyboardEvent, MouseEvent, ReactNode, SyntheticEvent } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Folder, HardDrive, Images, LayoutGrid, List, Search } from 'lucide-react';
import type { Project } from '../../hooks/useData';
import { useMediaQuery } from '../hooks';
import { CATEGORY_COLOR, CATEGORY_LABEL, dateRank, splitTitle, thumbOf } from '../projects';
import { useOS } from '../windows';

type Location = { kind: 'root' } | { kind: 'all' } | { kind: 'folder' | 'tag'; value: string };
type SortKey = 'name' | 'date' | 'kind';

const nameOf = (loc: Location) => {
  if (loc.kind === 'root') return 'Portfolio';
  if (loc.kind === 'all') return 'All Projects';
  return loc.kind === 'tag' ? (CATEGORY_LABEL[loc.value] ?? loc.value) : loc.value;
};

const same = (a: Location, b: Location) => nameOf(a) === nameOf(b) && a.kind === b.kind;

const fallBackToFull = (project: Project) => (e: SyntheticEvent<HTMLImageElement>) => {
  if (!e.currentTarget.src.endsWith(project.image)) e.currentTarget.src = project.image;
};

const Thumb = ({ project }: { project: Project }) => (
  <img src={thumbOf(project)} onError={fallBackToFull(project)} alt="" loading="lazy" draggable={false} />
);

const FolderIcon = () => (
  <svg viewBox="0 0 64 52" aria-hidden="true">
    <path d="M2 8a5 5 0 0 1 5-5h16l6 6h28a5 5 0 0 1 5 5v8H2z" fill="#2f8fe0" />
    <rect x="2" y="13" width="60" height="37" rx="5" fill="#62b8f8" />
  </svg>
);

/** Arrow keys walk the items the way Finder does. */
const moveFocus = (e: KeyboardEvent<HTMLElement>) => {
  if (!['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(e.key)) return;
  const items = [...e.currentTarget.querySelectorAll<HTMLElement>('[data-item]')];
  const at = items.indexOf(document.activeElement as HTMLElement);
  if (at < 0) return;
  e.preventDefault();
  const perRow = items.filter((i) => i.offsetTop === items[0].offsetTop).length;
  const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: perRow, ArrowUp: -perRow }[e.key]!;
  items[Math.max(0, Math.min(items.length - 1, at + step))].focus();
};

const FinderApp = () => {
  const { data, open } = useOS();
  const touch = useMediaQuery('(hover: none), (max-width: 767px)');
  const [history, setHistory] = useState<Location[]>([{ kind: 'all' }]);
  const [cursor, setCursor] = useState(0);
  const [view, setView] = useState<'icons' | 'list'>('icons');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [sort, setSort] = useState<{ key: SortKey; asc: boolean }>({ key: 'date', asc: false });

  const location = history[cursor];
  const folders = useMemo(() => [...new Set(data.projects.map((p) => splitTitle(p.title).folder))], [data]);
  const tags = useMemo(() => [...new Set(data.projects.map((p) => p.category))], [data]);

  const go = (loc: Location) => {
    setSelected(null);
    setQuery('');
    if (same(loc, location)) return;
    setHistory([...history.slice(0, cursor + 1), loc]);
    setCursor(cursor + 1);
  };
  const step = (by: number) => {
    setSelected(null);
    setCursor(cursor + by);
  };

  const term = query.trim().toLowerCase();
  const showFolders = location.kind === 'root' && !term;

  const projects = useMemo(() => {
    const compare: Record<SortKey, (a: Project, b: Project) => number> = {
      name: (a, b) => a.title.localeCompare(b.title),
      date: (a, b) => dateRank(a.completedDate) - dateRank(b.completedDate),
      kind: (a, b) => a.category.localeCompare(b.category),
    };
    return data.projects
      .filter((p) => {
        if (location.kind === 'folder' && splitTitle(p.title).folder !== location.value) return false;
        if (location.kind === 'tag' && p.category !== location.value) return false;
        return !term || `${p.title} ${p.technologies.join(' ')} ${p.description}`.toLowerCase().includes(term);
      })
      .sort((a, b) => compare[sort.key](a, b) * (sort.asc ? 1 : -1));
  }, [data, location, term, sort]);

  // Click selects and double-click opens. Touch, keyboard and assistive tech
  // (whose clicks report detail 0) open straight away.
  const itemProps = (key: string, activate: () => void) => ({
    type: 'button' as const,
    'data-item': true,
    'aria-pressed': selected === key,
    onFocus: () => setSelected(key),
    onClick: (e: MouseEvent) => {
      e.stopPropagation();
      if (touch || e.detail === 0) activate();
      else setSelected(key);
    },
    onDoubleClick: () => !touch && activate(),
  });

  const preview = projects.find((p) => `p${p.id}` === selected);
  const count = showFolders ? folders.length : projects.length;

  const place = (loc: Location, icon: ReactNode) => (
    <li key={`${loc.kind}-${nameOf(loc)}`}>
      <button type="button" aria-current={same(loc, location) ? 'page' : undefined} onClick={() => go(loc)}>
        {icon}
        <span>{nameOf(loc)}</span>
      </button>
    </li>
  );

  const sortHeader = (key: SortKey, label: string) => (
    <button
      type="button"
      aria-label={`Sort by ${label}`}
      onClick={() => setSort({ key, asc: sort.key === key ? !sort.asc : key !== 'date' })}
    >
      {label}
      {sort.key === key && (sort.asc ? <ChevronUp size={12} /> : <ChevronDown size={12} />)}
    </button>
  );

  return (
    <div className="finder">
      <nav className="finder-side" aria-label="Finder locations">
        <h3>Favorites</h3>
        <ul>
          {place({ kind: 'all' }, <Images size={15} />)}
          {place({ kind: 'root' }, <HardDrive size={15} />)}
        </ul>
        <h3>Folders</h3>
        <ul>{folders.map((f) => place({ kind: 'folder', value: f }, <Folder size={15} />))}</ul>
        <h3>Tags</h3>
        <ul>
          {tags.map((t) => place({ kind: 'tag', value: t }, <i className="tagdot" style={{ background: CATEGORY_COLOR[t] }} />))}
        </ul>
      </nav>

      <div className="finder-main">
        <div className="finder-bar">
          <div className="finder-nav">
            <button type="button" aria-label="Back" disabled={cursor === 0} onClick={() => step(-1)}><ChevronLeft size={18} /></button>
            <button type="button" aria-label="Forward" disabled={cursor === history.length - 1} onClick={() => step(1)}><ChevronRight size={18} /></button>
          </div>
          <h3>{nameOf(location)}</h3>
          <div className="segmented" role="group" aria-label="View">
            <button type="button" aria-label="Icon view" aria-pressed={view === 'icons'} onClick={() => setView('icons')}><LayoutGrid size={15} /></button>
            <button type="button" aria-label="List view" aria-pressed={view === 'list'} onClick={() => setView('list')}><List size={15} /></button>
          </div>
          <label className="finder-search">
            <Search size={14} />
            <input type="search" placeholder="Search" aria-label="Search projects" value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
        </div>

        <div className="finder-content">
          <div className="finder-items" onClick={() => setSelected(null)} onKeyDown={moveFocus}>
            {showFolders ? (
              <div className="finder-grid">
                {folders.map((f) => (
                  <button key={f} className="finder-icon" {...itemProps(`f${f}`, () => go({ kind: 'folder', value: f }))}>
                    <span className="pic folder"><FolderIcon /></span>
                    <span className="name">{f}</span>
                  </button>
                ))}
              </div>
            ) : projects.length === 0 ? (
              <p className="empty">No projects match “{query}”.</p>
            ) : view === 'icons' ? (
              <div className="finder-grid">
                {projects.map((p) => (
                  <button key={p.id} className="finder-icon" title={p.title} {...itemProps(`p${p.id}`, () => open(`project:${p.id}`))}>
                    <span className="pic"><Thumb project={p} /></span>
                    <span className="name">{splitTitle(p.title).name}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="finder-list">
                <div className="finder-row finder-head">
                  {sortHeader('name', 'Name')}
                  {sortHeader('date', 'Completed')}
                  {sortHeader('kind', 'Kind')}
                </div>
                {projects.map((p) => (
                  <button key={p.id} className="finder-row" {...itemProps(`p${p.id}`, () => open(`project:${p.id}`))}>
                    <span><Thumb project={p} />{splitTitle(p.title).name}</span>
                    <span>{p.completedDate ?? '—'}</span>
                    <span><i className="tagdot" style={{ background: CATEGORY_COLOR[p.category] }} />{CATEGORY_LABEL[p.category] ?? p.category}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {preview && (
            <aside className="finder-preview" aria-label="Preview">
              <Thumb project={preview} />
              <h4>{splitTitle(preview.title).name}</h4>
              <p className="muted">{splitTitle(preview.title).folder}</p>
              <p className="desc">{preview.description}</p>
              <dl>
                <dt>Completed</dt><dd>{preview.completedDate ?? '—'}</dd>
                <dt>Duration</dt><dd>{preview.duration ?? '—'}</dd>
              </dl>
              <button type="button" className="os-btn os-btn-primary" onClick={() => open(`project:${preview.id}`)}>Open</button>
            </aside>
          )}
        </div>

        <footer className="finder-status">
          {count} {count === 1 ? 'item' : 'items'}
          <span>{touch ? 'Tap to open' : 'Double-click to open'}</span>
        </footer>
      </div>
    </div>
  );
};

export default FinderApp;
