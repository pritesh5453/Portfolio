import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUpRight, CalendarDays, ClipboardCheck, House, Leaf, Package, ScanLine, Search, Ticket, Truck, X } from 'lucide-react';

const filters = ['All', 'Operations', 'Logistics', 'Consumer', 'Events'];
 
const artwork = {
  inventory: { icon: Package, labels: ['Stock', 'Orders', 'Purchases'] },
  route: { icon: Truck, labels: ['Pickup', 'In transit', 'Delivered'] },
  impact: { icon: Leaf, labels: ['Contribute', 'My impact', 'Rewards'] },
  tickets: { icon: Ticket, labels: ['Event', 'Venue', 'Tickets'] },
  booking: { icon: House, labels: ['Service', 'Address', 'Time slot'] },
  schedule: { icon: CalendarDays, labels: ['New request', 'Scheduled', 'In progress'] },
  scan: { icon: ScanLine, labels: ['Scan', 'Validate', 'Check in'] },
  reports: { icon: ClipboardCheck, labels: ['Attendance', 'Leaves', 'Work reports'] },
};

function ProjectArtwork({ project }) {
  const { icon: Icon, labels } = artwork[project.visual];

  if (project.image) {
    return <div className={`project-art project-art-photo art-${project.theme}`}><img src={project.image} alt="" loading="lazy" /></div>;
  }

  return (
    <div className={`project-art art-${project.theme}`} aria-hidden="true">
      <div className="art-scene">
        <div className="art-dashboard">
          <div className="art-window"><i /><i /><i /></div>
          <div className="art-dashboard-body">
            <p><Icon size={15} strokeWidth={2} />{project.category}</p>
            {labels.map((label) => (
              <div className="art-row" key={label}>
                <span>{label}</span><i />
              </div>
            ))}
          </div>
        </div>
        <div className="art-phone">
          <div className="art-camera" />
          <div className="art-phone-content">
            <div className="art-icon"><Icon size={20} strokeWidth={1.8} /></div>
            <strong>{labels[0]}</strong>
            <div className="art-chart"><i /><i /><i /><i /><i /><i /></div>
            <div className="art-phone-rows"><span>{labels[1]}</span><span>{labels[2]}</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ProjectDialog({ project, onClose }) {
  const dialog = useRef(null);
  const isOpen = Boolean(project);

  useEffect(() => {
    if (isOpen) dialog.current.showModal();
  }, [isOpen]);

  return (
    <dialog
      ref={dialog}
      className="project-dialog"
      aria-labelledby="project-dialog-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
    >
      {project && (
        <div className="dialog-body">
          <button
            type="button"
            className="icon-button dialog-close"
            aria-label="Close case study"
            onClick={() => dialog.current.close()}
          >
            <X size={22} />
          </button>
          <p className="eyebrow">{project.type}</p>
          <h2 id="project-dialog-title">{project.title}</h2>
          <p>{project.description}</p>
          <h3>Project highlights</h3>
          <ul className="case-highlights">
            {project.highlights.map((highlight) => <li key={highlight}>{highlight}</li>)}
          </ul>
          <ul className="tags" aria-label="Technologies">
            {project.stack.map((tech) => <li key={tech}>{tech}</li>)}
          </ul>
        </div>
      )}
    </dialog>
  );
}

export default function Project({ projects, otherProjects }) {
  const [filter, setFilter] = useState('All');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const search = useRef(null);
  const gridRef = useRef(null);
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const searching = terms.length > 0;
  const showFeatured = filter === 'All' && !searching;

  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!showFeatured || !grid) return;

    function updateFeaturedEntry() {
      const gridTop = grid.getBoundingClientRect().top + window.scrollY;
      const visibleAtTop = Math.max(0, document.documentElement.clientHeight - gridTop);
      grid.style.setProperty('--featured-entry-offset', `${Math.ceil(visibleAtTop)}px`);
    }

    updateFeaturedEntry();
    const resizeObserver = 'ResizeObserver' in window ? new ResizeObserver(updateFeaturedEntry) : null;
    resizeObserver?.observe(document.body);
    window.addEventListener('resize', updateFeaturedEntry);

    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener('resize', updateFeaturedEntry);
      grid.style.removeProperty('--featured-entry-offset');
    };
  }, [showFeatured, projects]);

  function matchesQuery(text) {
    const normalized = text.toLowerCase();
    return terms.every((term) => normalized.includes(term));
  }

  const visibleProjects = projects.filter(({ title, description, category, type, stack }) =>
    (filter === 'All' || filter === category) && matchesQuery([title, description, category, type, ...stack].join(' ')),
  );
  const visibleOtherProjects = otherProjects.filter(matchesQuery);

  function resetSearch() {
    setQuery('');
    setFilter('All');
    search.current?.focus();
  }

  return (
    <section className="section work-section" id="projects" aria-labelledby="projects-heading">
      <div className="container">
        <div className="section-heading">
          <h2 id="projects-heading">Selected work<span>.</span></h2>
          <p>Flutter projects I worked on at TechMET IT Solutions.</p>
        </div>
        <div className="project-toolbar">
          <div className="filters" role="group" aria-label="Filter case studies">
            {filters.map((category) => (
              <button
                type="button"
                key={category}
                className="filter-button"
                aria-pressed={filter === category}
                onClick={() => setFilter(category)}
              >
                {category}
              </button>
            ))}
          </div>
          <label className="project-search">
            <Search size={17} aria-hidden="true" />
            <span className="visually-hidden">Search projects</span>
            <input
              ref={search}
              type="search"
              value={query}
              placeholder="Search projects"
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
        </div>
        <p className="visually-hidden" role="status">
          {visibleProjects.length} {visibleProjects.length === 1 ? 'case study' : 'case studies'}
          {searching && `, ${visibleOtherProjects.length} more ${visibleOtherProjects.length === 1 ? 'project' : 'projects'}`}
        </p>
        {visibleProjects.length === 0 && (
          <div className="project-empty">
            <p>{visibleOtherProjects.length ? 'No matching case studies.' : 'No matching projects.'}</p>
            <button className="text-button" type="button" onClick={resetSearch}>Clear search and filters</button>
          </div>
        )}
        <div className="project-grid" key={filter} ref={gridRef}>
          {visibleProjects.map((project, index) => (
            <article
              className={`project-card ${index === 0 && showFeatured ? 'project-card-featured' : ''}`}
              key={project.id}
              aria-labelledby={`title-${project.id}`}
              data-reveal={(index + Number(showFeatured)) % 2 === 0 ? 'left' : 'right'}
            >
              <ProjectArtwork project={project} />
              <div className="project-body">
                <p className="project-type">{project.type}</p>
                <h3 id={`title-${project.id}`}>{project.title}</h3>
                <p className="project-description">{project.description}</p>
                <ul className="tags" aria-label="Technologies">
                  {project.stack.map((tech) => <li key={tech}>{tech}</li>)}
                </ul>
                <button
                  className="text-button"
                  type="button"
                  aria-label={`View case study for ${project.title}`}
                  onClick={() => setSelected(project)}
                >
                  View case study <ArrowUpRight size={17} aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
        {visibleOtherProjects.length > 0 && (
          <details className="other-projects" open={searching} data-reveal="right">
            <summary>More projects <span>({visibleOtherProjects.length})</span><ArrowDown size={18} aria-hidden="true" /></summary>
            <ul>
              {visibleOtherProjects.map((name) => <li key={name}>{name}</li>)}
            </ul>
          </details>
        )}
      </div>
      <ProjectDialog project={selected} onClose={() => setSelected(null)} />
    </section>
  );
}
