import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowUpRight, Menu, Moon, Sun, X } from 'lucide-react';
import { profile } from '../data/portfolio';

const links = [
  { title: 'Work', id: 'projects' },
  { title: 'About', id: 'about' },
  { title: 'Skills', id: 'skills' },
  { title: 'Education', id: 'edu' },
  { title: 'CV', id: 'resume' },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('portfolio-theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });
  const menuButton = useRef(null);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#1c1925' : '#faf8f4');
    try {
      localStorage.setItem('portfolio-theme', theme);
    } catch {
      // The current page can still use the selected theme.
    }
  }, [theme]);

  useEffect(() => {
    if (!open) return;

    function handleEscape(event) {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      setOpen(false);
      menuButton.current?.focus();
    }

    const desktop = window.matchMedia('(min-width: 801px)');

    function closeMenu() {
      setOpen(false);
    }

    document.addEventListener('keydown', handleEscape);
    window.addEventListener('hashchange', closeMenu);
    desktop.addEventListener('change', closeMenu);
    return () => {
      document.removeEventListener('keydown', handleEscape);
      window.removeEventListener('hashchange', closeMenu);
      desktop.removeEventListener('change', closeMenu);
    };
  }, [open]);

  return (
    <header className="site-header">
      <nav className="container nav-inner" aria-label="Main navigation">
        <a className="wordmark" href="#home" onClick={() => setOpen(false)} aria-label={`${profile.name} home`}>
          <span className="brand-mark" aria-hidden="true">pp</span>
          <span>{profile.name}</span>
        </a>
        <div className="nav-actions">
          <button
            type="button"
            className="icon-button theme-toggle"
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button
            type="button"
            ref={menuButton}
            className="icon-button menu-toggle"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="site-links"
            onClick={() => setOpen(!open)}
          >
            {open ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>
        <div id="site-links" className={`nav-links ${open ? 'nav-links-open' : ''}`}>
          {links.map(({ id, title }) => (
            <a key={id} href={`#${id}`} onClick={() => setOpen(false)}>{title}</a>
          ))}
          <a className="nav-contact" href="#contact" onClick={() => setOpen(false)}>
            Let’s talk <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </div>
      </nav>
    </header>
  );
}
