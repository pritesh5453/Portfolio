import { ArrowUp, Github, Instagram, Linkedin } from 'lucide-react';
import { profile } from '../data/portfolio';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner" data-reveal="left">
        <p>© {new Date().getFullYear()} {profile.name}</p>
        <div className="social-links" aria-label="Social profiles">
          <a href={profile.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub"><Github size={18} /></a>
          <a href={profile.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn"><Linkedin size={18} /></a>
          <a href={profile.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram"><Instagram size={18} /></a>
        </div>
        <a className="scroll-link" href="#home">Back to top <ArrowUp size={16} aria-hidden="true" /></a>
      </div>
    </footer>
  );
}
