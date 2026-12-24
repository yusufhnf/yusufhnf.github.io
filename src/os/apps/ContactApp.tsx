import type { FormEvent } from 'react';
import { BookOpen, Github, Instagram, Linkedin, Link, MapPin, Music, Phone, Send, Twitter } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useOS } from '../windows';

const SOCIAL_ICONS: Record<string, LucideIcon> = { Github, Linkedin, Twitter, BookOpen, Music, Instagram };

const ContactApp = () => {
  const { personal, social } = useOS().data;

  const compose = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const subject = encodeURIComponent(String(form.get('subject')));
    const body = encodeURIComponent(`${form.get('message')}\n\n${form.get('name')}`);
    window.location.href = `mailto:${personal.email}?subject=${subject}&body=${body}`;
  };

  return (
    <div className="app-contact">
      <form onSubmit={compose}>
        <div className="field">
          <span>To:</span>
          <a href={`mailto:${personal.email}`}>{personal.email}</a>
        </div>
        <label className="field">
          <span>From:</span>
          <input name="name" required autoComplete="name" placeholder="Your name" />
        </label>
        <label className="field">
          <span>Subject:</span>
          <input name="subject" required placeholder="What's this about?" />
        </label>
        <textarea name="message" required aria-label="Message" placeholder="Tell me about your project…" />
        <div className="send">
          <button type="submit" className="os-btn os-btn-primary"><Send size={14} /> Open in email app</button>
        </div>
      </form>
      <aside>
        <a href={`tel:${personal.phone.replace(/[^\d+]/g, '')}`}><Phone size={14} /> {personal.phone}</a>
        <span><MapPin size={14} /> {personal.location}</span>
        <ul>
          {social.map((s) => {
            const Icon = SOCIAL_ICONS[s.icon] ?? Link;
            return (
              <li key={s.platform}>
                <a href={s.url} target="_blank" rel="noopener noreferrer"><Icon size={14} /> {s.platform}</a>
              </li>
            );
          })}
        </ul>
      </aside>
    </div>
  );
};

export default ContactApp;
