import type { Project } from '../hooks/useData';

/** Titles read "Name - Client"; Finder shows the client as a folder. */
export const splitTitle = (title: string) => {
  const match = title.match(/^(.*) [-–] (.*)$/);
  return match ? { name: match[1], folder: match[2] } : { name: title, folder: 'Other' };
};

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const INDONESIAN: Record<string, string> = { mei: 'may', agu: 'aug', okt: 'oct', des: 'dec' };

/** Sortable number for dates such as "March 2025" or "Oktober 2024". */
export const dateRank = (date?: string) => {
  const [month = '', year = '0'] = (date ?? '').split(' ');
  const key = month.slice(0, 3).toLowerCase();
  return Number(year) * 12 + MONTHS.indexOf(INDONESIAN[key] ?? key);
};

export const CATEGORY_LABEL: Record<string, string> = {
  fullstack: 'Full Stack',
  frontend: 'Frontend',
  backend: 'Backend',
  design: 'Design',
};

export const CATEGORY_COLOR: Record<string, string> = {
  fullstack: '#af52de',
  frontend: '#0a84ff',
  backend: '#30b158',
  design: '#ff9f0a',
};

/** Small preview generated from /public/<name>.png; see README. */
export const thumbOf = (project: Project) =>
  project.image.startsWith('/') ? project.image.replace(/^\/(.+)\.\w+$/, '/thumbs/$1.jpg') : project.image;
