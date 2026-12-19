import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Menu, X } from 'lucide-react';

const links = [
  { title: 'Work', id: 'projects' },
  { title: 'About', id: 'about' },
  { title: 'Skills', id: 'skills' },
  { title: 'Education', id: 'edu' },
  { title: 'CV', id: 'resume' },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const menuButton = useRef(null);

  useEffect(() => {
    if (!open) return;

    function handleEscape(event) {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      setOpen(false);
      menuButton.current?.focus();
    }

    const desktop = window.matchMedia('(min-width: 761px)');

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
        <a className="wordmark" href="#home" onClick={() => setOpen(false)} aria-label="Pritesh Pawar home">
          <span className="brand-mark" aria-hidden="true">pp<span>.</span></span>
          <span>Pritesh Pawar</span>
        </a>
        <button
          type="button"
          ref={menuButton}
          className="icon-button menu-toggle"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          aria-controls="site-links"
          onClick={() => setOpen(!open)}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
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
