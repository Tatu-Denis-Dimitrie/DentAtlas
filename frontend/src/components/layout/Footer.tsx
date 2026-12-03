import { ArrowUp, Info } from 'lucide-react';
import Logo from './Logo';
import './Footer.css';

const SECTIONS = [
  { href: '#acasa', label: 'Acasă' },
  { href: '#explorare', label: 'Explorează dantura' },
  { href: '#anatomie', label: 'Straturile dintelui' },
  { href: '#tipuri', label: 'Tipuri de dinți' },
  { href: '#numerotare', label: 'Sisteme de numerotare' },
  { href: '#curiozitati', label: 'Curiozități' },
  { href: '#quiz', label: 'Quiz' },
] as const;

const TOPICS = ['Smalț și dentină', 'Pulpă, nervi și vase', 'Parodonțiu', 'Erupția dinților', 'FDI · Universal · Palmer'] as const;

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
              Atlas dentar interactiv: explorează în 3D toți dinții permanenți și temporari, straturile lor anatomice,
              nervii și vasele de sânge — direct în browser.
            </p>
            <p className="footer__disclaimer">
              <Info size={16} aria-hidden="true" />
              <span>Conținut educațional — nu înlocuiește consultul medical de specialitate.</span>
            </p>
          </div>

          <nav className="footer__col" aria-label="Secțiunile paginii">
            <h2 className="footer__title">Secțiuni</h2>
            <ul className="footer__links">
              {SECTIONS.map((s) => (
                <li key={s.href}>
                  <a href={s.href}>{s.label}</a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="footer__col">
            <h2 className="footer__title">Ce vei învăța</h2>
            <ul className="footer__topics">
              {TOPICS.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>

          <div className="footer__col">
            <h2 className="footer__title">Tehnologie</h2>
            <p className="footer__tech-line">{TECH.join(' · ')}</p>
            <ul className="footer__chips" aria-label="Tehnologii folosite">
              {TECH.map((t) => (
                <li key={t} className="footer__chip">
                  {t}
                </li>
              ))}
            </ul>
            <p className="footer__note">
              Modele 3D generate procedural din dimensiuni anatomice medii, randate în timp real cu WebGL.
            </p>
          </div>
        </div>

        <div className="footer__wordmark" aria-hidden="true">
          DentAtlas
        </div>

        <div className="footer__bottom">
          <p>© 2026 DentAtlas. Toate drepturile rezervate.</p>
          <p className="footer__bottom-mid">Creat pentru studenți, pacienți și curioși.</p>
          <a className="footer__top" href="#acasa">
            Înapoi sus
            <ArrowUp size={15} aria-hidden="true" />
          </a>
        </div>
      </div>
    </footer>
  );
}
