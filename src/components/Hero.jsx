import { ArrowDown, ArrowUpRight, Github, Linkedin, MapPin } from 'lucide-react';
import portrait from '../assets/images/portrait.webp';
import { profile } from '../data/portfolio';

export default function Hero({ image }) {
  return (
    <section id="home" className="hero" aria-labelledby="hero-heading">
      <div className="container hero-grid">
        <div className="hero-copy">
          <p className="hero-role"><span aria-hidden="true" />{profile.role}</p>
          <h1 id="hero-heading">{profile.name}<span>.</span></h1>
          <p className="hero-lede">
            I build Flutter apps for everyday work, from freight bookings and live tracking to inventory and field operations.
          </p>
          <div className="hero-actions">
            <a className="button button-primary" href="#projects">
              Explore my work <ArrowDown size={17} aria-hidden="true" />
            </a>
            <a className="button button-secondary" href={profile.resume} target="_blank" rel="noopener noreferrer">
              View CV <ArrowUpRight size={17} aria-hidden="true" />
            </a>
            <div className="social-links hero-social" aria-label="Social profiles">
              <a href={profile.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub"><Github size={18} /></a>
              <a href={profile.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn"><Linkedin size={18} /></a>
            </div>
          </div>
        </div>
        <figure className="hero-portrait">
          <div className="portrait-image">
            <img src={image || portrait} width="459" height="565" alt={profile.name} fetchPriority="high" />
          </div>
          <figcaption><MapPin size={14} aria-hidden="true" /> {profile.location}</figcaption>
        </figure>
      </div>
    </section>
  );
}
