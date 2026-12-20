import { ArrowDownRight, BriefcaseBusiness, MapPin } from 'lucide-react';
import { profile } from '../data/portfolio';

export default function About() {
  return (
    <section className="section about-section" id="about" aria-labelledby="about-heading">
      <div className="container about-grid">
        <div data-reveal="left">
          <h2 id="about-heading">A little about me<span>.</span></h2>
          <p className="about-location"><MapPin size={16} aria-hidden="true" /> {profile.location}</p>
        </div>
        <div className="about-copy" data-reveal="right">
          <p>I’m Pritesh, a Flutter developer with a background in frontend development and software testing. I enjoy turning complex workflows into screens people can use on the job.</p>
          <p>My work at TechMET IT Solutions covered Flutter apps for logistics, home services, events, and internal operations. I’ve worked on API-backed forms, real-time tracking, and practical details like loading and retry states.</p>
          <div className="experience">
            <div className="detail-icon"><BriefcaseBusiness size={20} aria-hidden="true" /></div>
            <div><h3>Flutter Developer</h3><p>TechMET IT Solutions</p></div>
          </div>
          <a className="text-button" href="#resume">
            Find my CV <ArrowDownRight size={16} aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
