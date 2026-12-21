import { useEffect, useRef, useState } from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import Project from './components/Project';
import About from './components/About';
import Skills from './components/Skills';
import Education from './components/Education';
import Resume from './components/Resume';
import Contact from './components/Contact';
import Footer from './components/Footer';
import Bot from './components/Bot';
import ScrollBackdrop from './components/ScrollBackdrop';
import { projects, otherProjects } from './data/portfolio';

export default function App() {
  const siteRef = useRef(null);
  const [content, setContent] = useState({ projects, otherProjects, portrait: '' });

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/portfolio', { signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then(value => {
        if (Array.isArray(value?.projects) && Array.isArray(value.otherProjects)) setContent(value);
      })
      .catch(() => {
        // The portfolio can render its original content if storage is unavailable.
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const site = siteRef.current;
    const hasScrollTimeline = CSS.supports('animation-timeline: view()') &&
      CSS.supports('animation-range: entry 0% entry 78%');
    if (hasScrollTimeline || !site || !('IntersectionObserver' in window)) return;

    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.12, rootMargin: '0px 0px -12px' });

    function observeReveals() {
      observer.disconnect();
      site.querySelectorAll('[data-reveal]:not(.is-visible)').forEach((element) => observer.observe(element));
    }

    const changes = new MutationObserver(observeReveals);
    changes.observe(site, { childList: true, subtree: true });
    observeReveals();

    return () => {
      changes.disconnect();
      observer.disconnect();
    };
  }, []);

  return (
    <div className="site-shell" ref={siteRef}>
      <ScrollBackdrop siteRef={siteRef} />
      <a className="skip-link" href="#main-content">Skip to content</a>
      <Navbar />
      <main id="main-content" tabIndex={-1}>
        <Hero image={content.portrait} />
        <Project projects={content.projects} otherProjects={content.otherProjects} />
        <About />
        <Skills />
        <Education />
        <Resume />
        <Contact />
      </main>
      <Footer />
      <Bot />
    </div>
  );
}
