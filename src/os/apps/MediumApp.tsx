import { ExternalLink } from 'lucide-react';
import { useMedium } from '../../hooks/useMedium';
import { useOS } from '../windows';

const MediumApp = () => {
  const { mediumProfile } = useOS().data.personal;
  const { articles, loading, error } = useMedium(mediumProfile.split('@')[1] ?? '');

  return (
    <div className="app-doc app-medium">
      <div className="medium-head">
        <h1>Articles</h1>
        <a className="os-btn" href={mediumProfile} target="_blank" rel="noopener noreferrer">
          Medium profile <ExternalLink size={13} />
        </a>
      </div>
      {loading && <p className="empty">Loading articles…</p>}
      {!loading && articles.length === 0 && (
        <p className="empty">
          {error ? 'Articles could not be loaded. Read them on the Medium profile instead.' : 'No articles published yet.'}
        </p>
      )}
      <ul>
        {articles.map((a) => (
          <li key={a.guid}>
            <a href={a.link} target="_blank" rel="noopener noreferrer">
              <span>
                <small>{new Date(a.pubDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</small>
                <strong>{a.title}</strong>
                <em>{a.description}</em>
              </span>
              {a.thumbnail && <img src={a.thumbnail} alt="" loading="lazy" />}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default MediumApp;
