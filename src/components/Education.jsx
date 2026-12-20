import { BookOpenCheck, GraduationCap } from 'lucide-react';

export default function Education() {
  return (
    <section className="section education-section" id="edu" aria-labelledby="education-heading">
      <div className="container about-grid">
        <h2 id="education-heading" data-reveal="left">Education<span>.</span></h2>
        <div className="education-list">
          <article data-reveal="right">
            <div className="detail-icon"><GraduationCap size={22} aria-hidden="true" /></div>
            <div><h3>Bachelor of Science</h3><p>Bhonsala Military College, Nashik</p></div>
            <span>2023</span>
          </article>
          <article data-reveal="left">
            <div className="detail-icon"><BookOpenCheck size={21} aria-hidden="true" /></div>
            <div><h3>Software Testing</h3><p>Naresh I Technologies, Hyderabad</p></div>
            <span>2023</span>
          </article>
        </div>
      </div>
    </section>
  );
}
