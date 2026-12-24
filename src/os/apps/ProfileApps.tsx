import { useState } from 'react';
import { ChevronRight, MapPin } from 'lucide-react';
import { privacyPolicies } from '../../privacyPolicies';
import { useOS } from '../windows';

export const HomeApp = () => {
  const { data, open } = useOS();
  const { personal, branding, experience, projects } = data;
  const job = experience[0];
  return (
    <div className="app-home">
      <img src={branding.avatarUrl} alt={personal.name} />
      <div>
        <h1>{personal.name}</h1>
        <p className="muted">{personal.tagline}</p>
        <dl>
          <dt>Role</dt>
          <dd>{personal.title}</dd>
          <dt>Now</dt>
          <dd>{job.title}, {job.company}</dd>
          <dt>Location</dt>
          <dd>{personal.location}</dd>
          <dt>Projects</dt>
          <dd>{projects.length}</dd>
        </dl>
        <div className="row">
          <button type="button" className="os-btn os-btn-primary" onClick={() => open('portfolio')}>View projects</button>
          <button type="button" className="os-btn" onClick={() => open('contact')}>Get in touch</button>
        </div>
      </div>
    </div>
  );
};

const EXPERTISE = [
  'Flutter Development',
  'iOS Development (Swift)',
  'Mobile App Development',
  'Cross-Platform Solutions',
  'UI/UX Implementation',
  'Technical Leadership',
];

export const AboutApp = () => {
  const { data } = useOS();
  return (
    <article className="app-doc">
      <h1>{data.sections.about.title}</h1>
      <p className="lede">{data.personal.bio}</p>
      <ul className="facts">
        {data.achievements.map((a) => (
          <li key={a.title}>
            <strong>{a.title}</strong>
            {a.description}
          </li>
        ))}
      </ul>
      <h2>Expertise</h2>
      <ul className="bullets two-col">
        {EXPERTISE.map((e) => <li key={e}>{e}</li>)}
      </ul>
      <h2>Values</h2>
      <dl className="values">
        {data.values.map((v) => (
          <div key={v.title}>
            <dt>{v.title}</dt>
            <dd>{v.description}</dd>
          </div>
        ))}
      </dl>
    </article>
  );
};

export const ExperienceApp = () => {
  const { data } = useOS();
  const [index, setIndex] = useState(0);
  const job = data.experience[index];
  return (
    <div className="app-split">
      <div className="split-list" role="group" aria-label="Jobs">
        {data.experience.map((e, i) => (
          <button key={e.company} type="button" aria-pressed={i === index} onClick={() => setIndex(i)}>
            <strong>{e.company}</strong>
            <span>{e.title}</span>
            <small>{e.period}</small>
          </button>
        ))}
      </div>
      <article className="app-doc" key={index}>
        <h1>{job.title}</h1>
        <p className="muted">
          {job.company} · {job.period} · {job.location}
        </p>
        <p className="lede">{job.description}</p>
        {job.achievements && (
          <>
            <h2>Key achievements</h2>
            <ul className="bullets">{job.achievements.map((a) => <li key={a}>{a}</li>)}</ul>
          </>
        )}
        {job.responsibilities && (
          <>
            <h2>Responsibilities</h2>
            <ul className="bullets">{job.responsibilities.map((r) => <li key={r}>{r}</li>)}</ul>
          </>
        )}
        {job.technologies && (
          <>
            <h2>Technologies</h2>
            <ul className="tags">{job.technologies.map((t) => <li key={t}>{t}</li>)}</ul>
          </>
        )}
      </article>
    </div>
  );
};

export const EducationApp = () => {
  const { data } = useOS();
  return (
    <div className="app-doc">
      {data.education.map((e) => (
        <article key={e.degree}>
          <h1>{e.degree}</h1>
          <p className="lede">{e.institution}</p>
          <p className="muted">
            <MapPin size={13} /> {e.location} · {e.period}
            {e.gpa && ` · GPA ${e.gpa}`}
          </p>
          <h2>Achievements</h2>
          <ul className="bullets">{e.achievements.map((a) => <li key={a}>{a}</li>)}</ul>
        </article>
      ))}
    </div>
  );
};

const LEVELS: [number, string][] = [
  [90, 'Expert'],
  [80, 'Advanced'],
  [70, 'Proficient'],
  [60, 'Intermediate'],
  [50, 'Basic'],
  [0, 'Learning'],
];

const TABS = [
  ['frontend', 'Frontend'],
  ['backend', 'Backend'],
  ['tools', 'Tools & DevOps'],
] as const;

export const TechStackApp = () => {
  const { data } = useOS();
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('frontend');
  return (
    <div className="app-tech">
      <div className="segmented" role="group" aria-label="Category">
        {TABS.map(([id, label]) => (
          <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>
      <table>
        <thead>
          <tr><th>Technology</th><th>Proficiency</th><th>Level</th></tr>
        </thead>
        <tbody>
          {[...data.skills[tab]].sort((a, b) => b.level - a.level).map((s) => (
            <tr key={s.name}>
              <td>{s.name}</td>
              <td>{LEVELS.find(([min]) => s.level >= min)![1]}</td>
              <td>
                <div className="meter"><i style={{ width: `${s.level}%` }} /></div>
                <span>{s.level}%</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted">Learning Rust, exploring Web3, interested in AI/ML.</p>
    </div>
  );
};

export const PoliciesApp = () => (
  <div className="app-doc">
    <p className="muted">Privacy policies for my published apps. Each opens in a new tab.</p>
    <ul className="linklist">
      {privacyPolicies.map((p) => (
        <li key={p.slug}>
          <a href={`#/privacy-policy/${p.slug}`} target="_blank" rel="noreferrer">
            {p.title}
            <ChevronRight size={16} />
          </a>
        </li>
      ))}
    </ul>
  </div>
);
