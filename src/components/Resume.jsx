import { ArrowUpRight, Download, FileText } from 'lucide-react';
import { profile } from '../data/portfolio';
 
export default function Resume() {
  return (
    <section className="resume-section" id="resume" aria-labelledby="resume-heading">
      <div className="container">
        <div className="resume-card" data-reveal="right">
          <div className="resume-copy">
            <h2 id="resume-heading">My CV<span>.</span></h2>
            <p>A summary of my Flutter work, experience, and education.</p>
            <div className="resume-actions">
              <a className="button button-primary" href={profile.resume} target="_blank" rel="noopener noreferrer">
                View CV <ArrowUpRight size={17} aria-hidden="true" />
              </a>
              <a className="button button-secondary" href={`${profile.resume}?download=1`}>
                Download PDF <Download size={17} aria-hidden="true" />
              </a>
            </div>
          </div>
          <div className="resume-art" aria-hidden="true">
            <div className="resume-paper">
              <FileText size={44} strokeWidth={1.4} />
              <span>PDF</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
