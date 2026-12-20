import { CodeXml, FlaskConical, Layers3, Smartphone } from 'lucide-react';

const skills = [
  { title: 'Mobile development', icon: Smartphone, items: ['Flutter', 'Dart', 'Riverpod', 'SharedPreferences'] },
  { title: 'APIs & integrations', icon: Layers3, items: ['REST APIs', 'Dio', 'Firebase', 'WebSocket', 'Google Maps'] },
  { title: 'Web development', icon: CodeXml, items: ['React', 'Angular', 'TypeScript', 'JavaScript', 'Bootstrap'] },
  { title: 'Testing & tools', icon: FlaskConical, items: ['Manual testing', 'Selenium', 'Java', 'Git', 'GitHub'] },
];

export default function Skills() {
  return (
    <section className="section skills-section" id="skills" aria-labelledby="skills-heading">
      <div className="container">
        <div className="section-heading" data-reveal>
          <h2 id="skills-heading">Tools I work with<span>.</span></h2>
        </div>
        <div className="skill-grid">
          {skills.map(({ title, icon, items }, index) => {
            const Icon = icon;
            return (
              <article className="skill-card" key={title} data-reveal={index % 2 === 0 ? 'left' : 'right'}>
                <div className="detail-icon"><Icon size={21} aria-hidden="true" /></div>
                <h3>{title}</h3>
                <ul className="tags">{items.map((item) => <li key={item}>{item}</li>)}</ul>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
