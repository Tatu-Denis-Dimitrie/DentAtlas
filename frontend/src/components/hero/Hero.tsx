/**
 * Hero (#home) — first impression of the landing page (docs/SPEC.md §5.5): headline with gradient text, lead,
 * two CTAs, mini stats, and on the right a 3D showcase of the lower left first molar (FDI 36) rendered by
 * ToothViewer3D in "showcase" mode, framed by glows, orbit lines and floating layer chips.
 */
import type { CSSProperties } from 'react';
import { ArrowRight, Layers } from 'lucide-react';
import { useAllTeeth } from '../../api/hooks';
import HeroShowcase from './HeroShowcase';
import './Hero.css';

/** Lower left first molar: 5 cusps, 2 roots, 3 canals — a very "readable" tooth in section. */
const SHOWCASE_FDI = 36;

const STATS = [
  { value: '32', label: 'permanent teeth' },
  { value: '20', label: 'primary teeth' },
  { value: '9', label: 'anatomical layers' },
] as const;

const delay = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties;

export default function Hero() {
  const { data, error } = useAllTeeth();
  const tooth = data?.find((t) => t.fdi === SHOWCASE_FDI);

  return (
    <section id="home" className="hero" aria-labelledby="hero-title">
      <div className="hero__bg" aria-hidden="true">
        <div className="hero__aurora hero__aurora--a" />
        <div className="hero__aurora hero__aurora--b" />
        <div className="hero__aurora hero__aurora--c" />
        <div className="hero__grid" />
        <div className="hero__fade" />
      </div>

      <div className="container hero__inner">
        <div className="hero__copy">
          <p className="eyebrow hero__in" style={delay(0)}>
            Interactive 3D dental atlas
          </p>
          <h1 id="hero-title" className="hero__title hero__in" style={delay(90)}>
            <span className="hero__line">Discover the anatomy</span>{' '}
            <span className="hero__line gradient-text">of every tooth</span>
          </h1>
          <p className="hero__lead hero__in" style={delay(180)}>
            All 32 permanent and 20 primary teeth, arranged on the dental arches in an interactive 3D model. Click any
            of them to see it in section: enamel, dentin, pulp, nerves and blood vessels.
          </p>
          <div className="hero__ctas hero__in" style={delay(270)}>
            <a className="btn btn-primary btn-lg hero__cta" href="#explore">
              Explore the teeth
              <ArrowRight size={18} aria-hidden="true" />
            </a>
            <a className="btn btn-ghost btn-lg hero__ghost" href="#anatomy">
              <Layers size={18} aria-hidden="true" />
              See the layers
            </a>
          </div>
          <dl className="hero__stats hero__in" style={delay(360)}>
            {STATS.map((s) => (
              <div key={s.label} className="hero__stat">
                <dt>{s.label}</dt>
                <dd>{s.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <HeroShowcase fdi={SHOWCASE_FDI} tooth={tooth} failed={!!error} style={delay(160)} />
      </div>

      <a className="hero__scroll" href="#explore">
        <span className="hero__mouse" aria-hidden="true">
          <span />
        </span>
        <span>Scroll</span>
      </a>
    </section>
  );
}
