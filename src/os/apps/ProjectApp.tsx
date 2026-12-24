import { ExternalLink } from 'lucide-react';
import type { Project } from '../../hooks/useData';
import { CATEGORY_LABEL } from '../projects';
import { useOS } from '../windows';

const LINKS: [keyof Project & ('liveUrl' | 'playStoreUrl' | 'appStoreUrl' | 'githubUrl'), string][] = [
  ['liveUrl', 'Live site'],
  ['appStoreUrl', 'App Store'],
  ['playStoreUrl', 'Google Play'],
  ['githubUrl', 'Source code'],
];

const ProjectApp = ({ projectId }: { projectId: number }) => {
  const project = useOS().data.projects.find((p) => p.id === projectId);
  if (!project) return <p className="empty">This project is no longer listed.</p>;
  const links = LINKS.filter(([key]) => project[key]);

  return (
    <article className="app-doc app-project">
      <img className="shot" src={project.image} alt={`${project.title} preview`} />
      <h1>{project.title}</h1>
      <p className="muted">
        {[CATEGORY_LABEL[project.category] ?? project.category, project.completedDate, project.duration]
          .filter(Boolean)
          .join(' · ')}
      </p>
      {links.length > 0 ? (
        <div className="row">
          {links.map(([key, label], i) => (
            <a
              key={key}
              className={`os-btn ${i === 0 ? 'os-btn-primary' : ''}`}
              href={project[key]}
              target="_blank"
              rel="noopener noreferrer"
            >
              {label} <ExternalLink size={13} />
            </a>
          ))}
        </div>
      ) : (
        <p className="muted">This project is private, so there is no public link.</p>
      )}
      <p className="lede">{project.detailedDescription || project.description}</p>
      {project.features && (
        <>
          <h2>Key features</h2>
          <ul className="bullets">{project.features.map((f) => <li key={f}>{f}</li>)}</ul>
        </>
      )}
      {project.challenges && (
        <>
          <h2>Challenges and solutions</h2>
          <dl className="values">
            {project.challenges.map((c) => (
              <div key={c.challenge}>
                <dt>{c.challenge}</dt>
                <dd>{c.solution}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
      <h2>Technologies</h2>
      <ul className="tags">{project.technologies.map((t) => <li key={t}>{t}</li>)}</ul>
    </article>
  );
};

export default ProjectApp;
