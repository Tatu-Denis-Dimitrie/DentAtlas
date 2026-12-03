import { ArrowUp, Info } from 'lucide-react';
import Logo from './Logo';
import './Footer.css';

const SECTIONS = [
  { href: '#home', label: 'Home' },
  { href: '#explore', label: 'Explore the teeth' },
  { href: '#anatomy', label: 'Tooth layers' },
  { href: '#types', label: 'Tooth types' },
  { href: '#numbering', label: 'Numbering systems' },
  { href: '#facts', label: 'Facts' },
  { href: '#quiz', label: 'Quiz' },
] as const;

const TOPICS = ['Enamel and dentin', 'Pulp, nerves and vessels', 'Periodontium', 'Tooth eruption', 'FDI · Universal · Palmer'] as const;

const TECH = ['ASP.NET Core 10', 'React', 'Three.js'] as const;

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer__glow" aria-hidden="true" />
      <div className="container">
        <div className="footer__grid">
          <div className="footer__brand">
            <Logo />
            <p className="footer__desc">
              An interactive dental atlas: explore every permanent and primary tooth in 3D, with its anatomical layers,
              nerves and blood vessels, right in your browser.
            </p>
            <p className="footer__disclaimer">
              <Info size={16} aria-hidden="true" />
              <span>Educational content, not a substitute for professional medical advice.</span>
            </p>
          </div>

          <nav className="footer__col" aria-label="Page sections">
            <h2 className="footer__title">Sections</h2>
            <ul className="footer__links">
              {SECTIONS.map((s) => (
                <li key={s.href}>
                  <a href={s.href}>{s.label}</a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="footer__col">
            <h2 className="footer__title">What you will learn</h2>
            <ul className="footer__topics">
              {TOPICS.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>

          <div className="footer__col">
            <h2 className="footer__title">Technology</h2>
            <p className="footer__tech-line">{TECH.join(' · ')}</p>
            <ul className="footer__chips" aria-label="Technologies used">
              {TECH.map((t) => (
                <li key={t} className="footer__chip">
                  {t}
                </li>
              ))}
            </ul>
            <p className="footer__note">
              3D models generated procedurally from average anatomical dimensions and rendered in real time with WebGL.
            </p>
          </div>
        </div>

        <div className="footer__wordmark" aria-hidden="true">
          DentAtlas
        </div>

        <div className="footer__bottom">
          <p>© 2026 DentAtlas. All rights reserved.</p>
          <p className="footer__bottom-mid">Made for students, patients and the curious.</p>
          <a className="footer__top" href="#home">
            Back to top
            <ArrowUp size={15} aria-hidden="true" />
          </a>
        </div>
      </div>
    </footer>
  );
}
