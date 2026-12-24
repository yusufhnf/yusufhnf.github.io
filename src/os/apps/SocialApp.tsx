import { ExternalLink } from 'lucide-react';
import BrandIcon from '../BrandIcon';
import { BRANDS } from '../brands';
import { useOS } from '../windows';

/** "@name" from a profile URL; store pages carry an id instead of a name. */
const handleOf = (url: string) => {
  const { pathname, search } = new URL(url);
  const name = pathname.split('/').filter(Boolean).pop();
  return search || !name ? 'My published apps' : `@${name.replace(/^@/, '')}`;
};

const SocialApp = () => {
  const { branding, personal, social } = useOS().data;
  return (
    <div className="app-doc app-social">
      <div className="social-head">
        <img src={branding.avatarUrl} alt="" />
        <div>
          <h1>{personal.name}</h1>
          <p className="muted">{personal.title}</p>
        </div>
      </div>
      <ul>
        {social.map((s) => (
          <li key={s.platform}>
            <a href={s.url} target="_blank" rel="noopener noreferrer">
              <span className="brand" style={{ background: BRANDS[s.icon]?.color }}>
                <BrandIcon icon={s.icon} size={20} />
              </span>
              <span className="who">
                <strong>{s.platform}</strong>
                <small>{handleOf(s.url)}</small>
              </span>
              <ExternalLink size={14} aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default SocialApp;
