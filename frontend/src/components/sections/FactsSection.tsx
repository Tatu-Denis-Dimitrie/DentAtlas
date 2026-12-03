/**
 * FactsSection (#curiozitati) — "Curiozități": bento grid with the overview stats as animated numbers (count-up when
 * they scroll into view; only the numeric part animates: "96%", "0,2 mm", "3–4") and the facts as icon cards.
 * docs/SPEC.md §5.5 item 7.
 */
import { useMemo, type CSSProperties } from 'react';
import {
  Activity,
  Baby,
  Brain,
  Clock,
  Droplets,
  Gem,
  Heart,
  Shield,
  Sparkles,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { useOverview } from '../../api/hooks';
import type { OverviewFact, OverviewStat } from '../../types';
import { ErrorState, Reveal, SectionHead } from './sectionKit';
import { cx, formatToken, tokenizeValue, useInView, useProgress } from './sectionHooks';
import './FactsSection.css';

type CSSVars = CSSProperties & Record<`--${string}`, string | number>;

interface IconSpec {
  Icon: LucideIcon;
  color: string;
}

/** Icon hints coming from the API → lucide icon + accent colour (fallback: sparkles). */
const ICONS: Record<string, IconSpec> = {
  shield: { Icon: Shield, color: '#5eead4' },
  zap: { Icon: Zap, color: '#fbbf24' },
  activity: { Icon: Activity, color: '#38bdf8' },
  sparkles: { Icon: Sparkles, color: '#c4b5fd' },
  clock: { Icon: Clock, color: '#7dd3fc' },
  heart: { Icon: Heart, color: '#fb7185' },
  brain: { Icon: Brain, color: '#a78bfa' },
  droplets: { Icon: Droplets, color: '#38bdf8' },
  gem: { Icon: Gem, color: '#5eead4' },
  baby: { Icon: Baby, color: '#fbbf24' },
};
const ICON_ALIASES: Record<string, string> = { droplet: 'droplets', timer: 'clock', sparkle: 'sparkles', diamond: 'gem' };

function iconFor(hint: string | null | undefined): IconSpec {
  const key = (hint ?? '').trim().toLowerCase().replace(/[^a-z]/g, '');
  return ICONS[key] ?? ICONS[ICON_ALIASES[key] ?? ''] ?? ICONS.sparkles;
}

const STAT_ACCENTS = ['#5eead4', '#38bdf8', '#a78bfa', '#fbbf24'];

/**
 * Column spans (out of 4) for the facts after the featured one: rows of three facts alternate [2,1,1] / [1,1,2];
 * a remainder of two facts becomes [2,2] and a single one a full-width banner, so every row is filled.
 */
function factSpans(n: number): (1 | 2 | 4)[] {
  const spans: (1 | 2 | 4)[] = [];
  let row = 0;
  for (let i = 0; i < n; row++) {
    const left = n - i;
    if (left >= 3) {
      spans.push(...((row % 2 === 0 ? [2, 1, 1] : [1, 1, 2]) as (1 | 2)[]));
      i += 3;
    } else if (left === 2) {
      spans.push(2, 2);
      i += 2;
    } else {
      spans.push(4);
      i += 1;
    }
  }
  return spans;
}

export default function FactsSection() {
  const { data, error, loading, reload } = useOverview();

  return (
    <section id="curiozitati" className="section facts" aria-labelledby="curiozitati-title">
      <div className="sx-ambient facts__ambient" aria-hidden="true" />
      <div className="container sx-rel">
        <SectionHead
          id="curiozitati"
          align="center"
          eyebrow="Știai că?"
          title={
            <>
              Curiozități <span className="gradient-text">dentare</span>
            </>
          }
          lead="Cifre și fapte surprinzătoare despre structurile mici care lucrează pentru tine la fiecare înghițitură, o viață întreagă."
        />
        {data ? (
          <Bento stats={data.stats} facts={data.facts} />
        ) : error ? (
          <ErrorState what="curiozitățile" error={error} onRetry={reload} retrying={loading} />
        ) : (
          <BentoSkeleton />
        )}
      </div>
    </section>
  );
}

function Bento({ stats, facts }: { stats: OverviewStat[]; facts: OverviewFact[] }) {
  const [featured, ...rest] = facts;
  const spans = useMemo(() => factSpans(rest.length), [rest.length]);
  let order = 0;
  const nextDelay = () => Math.min(order++, 8) * 70;

  return (
    <div className="facts__grid">
      {stats.slice(0, 2).map((s, i) => (
        <StatTile key={`${s.label}-${i}`} stat={s} accent={STAT_ACCENTS[i % 4]} delay={nextDelay()} />
      ))}
      {featured ? <FactTile fact={featured} variant="feature" delay={nextDelay()} /> : null}
      {stats.slice(2).map((s, i) => (
        <StatTile key={`${s.label}-${i + 2}`} stat={s} accent={STAT_ACCENTS[(i + 2) % 4]} delay={nextDelay()} />
      ))}
      {rest.map((f, i) => (
        <FactTile
          key={`${f.title}-${i}`}
          fact={f}
          variant={spans[i] === 4 ? 'banner' : spans[i] === 2 ? 'wide' : 'small'}
          delay={nextDelay()}
        />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------ */

function StatTile({ stat, accent, delay }: { stat: OverviewStat; accent: string; delay: number }) {
  const [ref, inView] = useInView<HTMLDivElement>({ rootMargin: '0px 0px -12% 0px' });
  const progress = useProgress(inView, 1800, delay + 150);
  const tokens = useMemo(() => tokenizeValue(stat.value), [stat.value]);
  const percent = /%/.test(stat.value) ? tokens.find((t) => t.kind === 'num') : undefined;
  const percentValue = percent && percent.kind === 'num' ? Math.min(100, percent.value) : null;

  return (
    <Reveal className="facts__tile facts__stat" delay={delay} style={{ '--c': accent } as CSSVars}>
      <div ref={ref} className="facts__stat-inner">
        <p className="facts__value">
          <span aria-hidden="true">
            {tokens.map((t, i) =>
              t.kind === 'text' ? (
                <span key={i} className={cx('facts__unit', /^\s*[–—-]\s*$/.test(t.text) && 'is-sep')}>
                  {t.text}
                </span>
              ) : (
                // Each number sits in a slot as wide as its final value, so nothing shifts while counting.
                <span key={i} className="facts__num">
                  <span className="facts__num-final">{formatToken(t, t.value)}</span>
                  <span>{formatToken(t, t.value * progress)}</span>
                </span>
              ),
            )}
          </span>
          <span className="visually-hidden">{stat.value}</span>
        </p>
        <p className="facts__label">{stat.label}</p>
        {stat.detail ? <p className="facts__detail">{stat.detail}</p> : null}
        {percentValue != null ? (
          <span className="facts__meter" aria-hidden="true">
            <span style={{ transform: `scaleX(${(percentValue / 100) * progress})` }} />
          </span>
        ) : null}
      </div>
    </Reveal>
  );
}

/* ------------------------------------------------------------------------------------------------ */

type FactVariant = 'feature' | 'wide' | 'small' | 'banner';

function FactTile({ fact, variant, delay }: { fact: OverviewFact; variant: FactVariant; delay: number }) {
  const { Icon, color } = iconFor(fact.icon);
  return (
    <Reveal
      as="article"
      className={cx('facts__tile facts__fact', `facts__fact--${variant}`)}
      delay={delay}
      style={{ '--c': color } as CSSVars}
    >
      {variant === 'feature' ? (
        <span className="facts__bg-icon" aria-hidden="true">
          <Icon size={220} strokeWidth={1} />
        </span>
      ) : null}
      <span className="facts__icon" aria-hidden="true">
        <Icon size={variant === 'feature' ? 26 : 20} strokeWidth={1.9} />
      </span>
      <div className="facts__fact-text">
        <h3 className="facts__fact-title">{fact.title}</h3>
        <p className="facts__fact-body">{fact.text}</p>
      </div>
    </Reveal>
  );
}

function BentoSkeleton() {
  return (
    <div className="facts__grid" aria-busy="true" aria-label="Se încarcă curiozitățile">
      {[0, 1].map((i) => (
        <div key={`s${i}`} className="facts__tile facts__stat skeleton" aria-hidden="true" />
      ))}
      <div className="facts__tile facts__fact facts__fact--feature skeleton" aria-hidden="true" />
      {[2, 3].map((i) => (
        <div key={`s${i}`} className="facts__tile facts__stat skeleton" aria-hidden="true" />
      ))}
      {(['wide', 'small', 'small'] as const).map((v, i) => (
        <div key={`f${i}`} className={`facts__tile facts__fact facts__fact--${v} skeleton`} aria-hidden="true" />
      ))}
    </div>
  );
}
