import { ArrowDown, ArrowDownRight, ArrowUpRight, Github, Linkedin, MapPin, Smartphone } from 'lucide-react';
import portrait from '../assets/images/portrait.webp';
import { profile } from '../data/portfolio';

export default function Hero() {
  return (
    <section id="home" className="hero" aria-labelledby="hero-heading">
      <div className="container">
        <div className="hero-grid">
          <div className="hero-copy">
            <p className="eyebrow hero-role"><Smartphone size={15} aria-hidden="true" /> {profile.role}</p>
            <h1 id="hero-heading">Pritesh<br />Pawar<span>.</span></h1>
            <p className="hero-lede">
              I build Flutter apps for everyday work, from freight bookings and live tracking to inventory and field operations.
            </p>
            <div className="hero-actions">
              <a className="button button-primary" href="#projects">
                Explore my work <ArrowDownRight size={19} aria-hidden="true" />
              </a>
              <a className="button button-secondary" href={profile.resume} target="_blank" rel="noopener noreferrer">
                View CV <ArrowUpRight size={17} aria-hidden="true" />
              </a>
            </div>
          </div>
          <figure className="portrait-frame">
            <div className="portrait-image">
              <img src={portrait} width="459" height="565" alt="Pritesh Pawar" fetchPriority="high" />
            </div>
            <figcaption><MapPin size={15} aria-hidden="true" /> {profile.location}</figcaption>
          </figure>
        </div>
        <div className="hero-bottom">
          <a className="scroll-link" href="#projects"><ArrowDown size={15} aria-hidden="true" /> Selected work</a>
          <div className="social-links" aria-label="Social profiles">
            <a href={profile.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub"><Github size={19} /></a>
            <a href={profile.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn"><Linkedin size={19} /></a>
          </div>
        </div>
      </div>
    </section>
  );
}
