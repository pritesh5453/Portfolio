import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, FolderOpen, Mail, MessageCircle, X } from 'lucide-react';
import { profile } from '../data/portfolio';

export default function Bot() {
  const [open, setOpen] = useState(false);
  const toggle = useRef(null);
  const widget = useRef(null);

  useEffect(() => {
    if (!open) return;

    function closeOnEscape(event) {
      if (event.key !== 'Escape' || event.defaultPrevented || document.querySelector('dialog[open]')) return;
      setOpen(false);
      toggle.current?.focus();
    }

    function closeOnOutsideClick(event) {
      if (!widget.current?.contains(event.target)) setOpen(false);
    }

    document.addEventListener('keydown', closeOnEscape);
    document.addEventListener('pointerdown', closeOnOutsideClick);
    return () => {
      document.removeEventListener('keydown', closeOnEscape);
      document.removeEventListener('pointerdown', closeOnOutsideClick);
    };
  }, [open]);

  return (
    <div className="quick-contact" ref={widget}>
      <button
        type="button"
        ref={toggle}
        className="quick-toggle"
        aria-label={open ? 'Close quick links' : 'Open quick links'}
        aria-expanded={open}
        aria-controls="quick-links"
        onClick={() => setOpen(!open)}
      >
        {open ? <X size={23} /> : <MessageCircle size={23} />}
      </button>
      <aside id="quick-links" className="quick-panel" aria-labelledby="quick-links-title" hidden={!open}>
        <h2 id="quick-links-title">Hi, I’m Pritesh.</h2>
        <p>Looking for my work or want to get in touch?</p>
        <a href="#projects" onClick={() => setOpen(false)}>
          <FolderOpen size={17} aria-hidden="true" /> Browse projects <ArrowUpRight size={15} aria-hidden="true" />
        </a>
        <a href="#contact" onClick={() => setOpen(false)}>
          <MessageCircle size={17} aria-hidden="true" /> Contact form <ArrowUpRight size={15} aria-hidden="true" />
        </a>
        <a href={`mailto:${profile.email}`}>
          <Mail size={17} aria-hidden="true" /> Email me <ArrowUpRight size={15} aria-hidden="true" />
        </a>
      </aside>
    </div>
  );
}
