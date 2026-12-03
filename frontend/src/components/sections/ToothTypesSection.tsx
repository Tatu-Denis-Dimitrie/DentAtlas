/**
 * ToothTypesSection (#tipuri) — "Tipuri de dinți": the four tooth types with SVG silhouettes, counts, shape and
 * function; "Vezi în explorator" filters the 3D explorer (store.setTypeFilter) and jumps to #explorare.
 * docs/SPEC.md §5.5 item 5.
 */
import { useState, type CSSProperties } from 'react';
import { ArrowRight, Filter, ScanLine } from 'lucide-react';
import { useOverview } from '../../api/hooks';
import { TYPE_ORDER } from '../../lib/teeth';
import { store, useAppStore } from '../../state/store';
import { TYPE_COLORS } from '../../three/palette';
import type { ToothType, ToothTypeInfo } from '../../types';
import { ErrorState, Reveal, SectionHead } from './sectionKit';
import { cx } from './sectionHooks';
import ToothSilhouette from './ToothSilhouette';
import './ToothTypesSection.css';

type CSSVars = CSSProperties & Record<`--${string}`, string | number>;

/** Articulated / genitive plural forms for accessible names ("incisivii", "a incisivilor"). */
const TYPE_FORMS: Record<ToothType, { def: string; gen: string }> = {
  incisor: { def: 'incisivii', gen: 'incisivilor' },
  canine: { def: 'caninii', gen: 'caninilor' },
  premolar: { def: 'premolarii', gen: 'premolarilor' },
  molar: { def: 'molarii', gen: 'molarilor' },
};

const COUNT_WORDS = ['niciunul', 'unul', 'doi', 'trei', 'patru'];
const countWord = (total: number) => {
  const n = total / 4;
  return Number.isInteger(n) && n < COUNT_WORDS.length ? COUNT_WORDS[n] : String(n);
};

/** "Câte doi în fiecare cadran; …" — where the type sits in each quadrant, for both dentitions. */
function quadrantText(info: ToothTypeInfo): string {
  const perm = `Câte ${countWord(info.permanentCount)} în fiecare cadran`;
  if (info.primaryCount === info.permanentCount) return `${perm}, în ambele dentiții`;
  if (info.primaryCount === 0) return `${perm}; lipsesc din dentiția temporară`;
  return `${perm} (${countWord(info.primaryCount)} în dentiția temporară)`;
}

export default function ToothTypesSection() {
  const { data, error, loading, reload } = useOverview();
  const typeFilter = useAppStore((s) => s.typeFilter);

  const types = data
    ? [...data.toothTypes].sort((a, b) => TYPE_ORDER.indexOf(a.type) - TYPE_ORDER.indexOf(b.type))
    : undefined;

  return (
    <section id="tipuri" className="section tt" aria-labelledby="tipuri-title">
      <div className="sx-ambient tt__ambient" aria-hidden="true" />
      <div className="container sx-rel">
        <SectionHead
          id="tipuri"
          align="center"
          eyebrow="Morfologie"
          title={
            <>
              Tipuri de <span className="gradient-text">dinți</span>
            </>
          }
          lead="Fiecare dinte are forma potrivită pentru rolul lui: incisivii taie, caninii sfâșie, premolarii zdrobesc, iar molarii macină. Împreună alcătuiesc o trusă de unelte perfect coordonată."
        />

        {types ? (
          <ul className="tt__grid">
            {types.map((info, i) => (
              <Reveal as="li" key={info.type} className="tt__item" delay={i * 90}>
                <TypeCard info={info} index={i} filtered={typeFilter === info.type} />
              </Reveal>
            ))}
          </ul>
        ) : error ? (
          <ErrorState what="tipurile de dinți" error={error} onRetry={reload} retrying={loading} />
        ) : (
          <ul className="tt__grid" aria-busy="true" aria-label="Se încarcă tipurile de dinți">
            {TYPE_ORDER.map((t) => (
              <li key={t} className="tt__item">
                <div className="tt__card tt__card--skeleton" aria-hidden="true">
                  <div className="skeleton tt__sk-stage" />
                  <div className="skeleton tt__sk-line" style={{ width: '50%', height: 24 }} />
                  <div className="skeleton tt__sk-line" style={{ width: '90%' }} />
                  <div className="skeleton tt__sk-line" style={{ width: '75%' }} />
                  <div className="skeleton tt__sk-line" style={{ width: '82%' }} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

interface TypeCardProps {
  info: ToothTypeInfo;
  index: number;
  filtered: boolean;
}

function TypeCard({ info, index, filtered }: TypeCardProps) {
  const [xray, setXray] = useState(false);
  const color = TYPE_COLORS[info.type];
  const titleId = `tip-${info.type}-titlu`;

  return (
    <article
      className={cx('tt__card', xray && 'is-xray', filtered && 'is-filtered')}
      style={{ '--tt': color } as CSSVars}
      aria-labelledby={titleId}
    >
      <div className="tt__stage">
        <span className="tt__index" aria-hidden="true">
          {String(index + 1).padStart(2, '0')}
        </span>
        <button
          type="button"
          className="tt__xray"
          aria-pressed={xray}
          aria-label={`Arată structura internă a ${TYPE_FORMS[info.type].gen}`}
          title="Arată structura internă"
          onClick={() => setXray((v) => !v)}
        >
          <ScanLine size={16} aria-hidden="true" />
        </button>
        <div className="tt__figure">
          <ToothSilhouette type={info.type} xray={xray} />
        </div>
        {filtered ? (
          <span className="tt__filtered">
            <Filter size={12} aria-hidden="true" />
            Filtru activ
          </span>
        ) : null}
      </div>

      <div className="tt__body">
        <header className="tt__head">
          <h3 id={titleId} className="tt__name">
            {info.pluralName}
          </h3>
          <p className="tt__function">{info.function}</p>
        </header>

        <dl className="tt__counts">
          <div className="tt__count">
            <dt>dentiția permanentă</dt>
            <dd>{info.permanentCount}</dd>
          </div>
          <div className={cx('tt__count', info.primaryCount === 0 && 'is-zero')}>
            <dt>dentiția temporară</dt>
            <dd>{info.primaryCount}</dd>
          </div>
        </dl>

        <div className="tt__where">
          <MiniArch type={info.type} />
          <p>{quadrantText(info)}</p>
        </div>

        <div className="tt__detail">
          <h4 className="tt__label">Formă</h4>
          <p>{info.shape}</p>
        </div>

        <p className="tt__desc">{info.description}</p>

        <a className="btn tt__cta" href="#explorare" onClick={() => store.setTypeFilter(info.type)}>
          Vezi în explorator
          <span className="visually-hidden"> — {TYPE_FORMS[info.type].def}</span>
          <ArrowRight size={16} aria-hidden="true" />
        </a>
      </div>
    </article>
  );
}

/* ------------------------------------------------------------------------------------------------ */

/** Positions 1–8 of a permanent quadrant → tooth type. */
const POSITION_TYPES: readonly ToothType[] = [
  'incisor',
  'incisor',
  'canine',
  'premolar',
  'premolar',
  'molar',
  'molar',
  'molar',
];
/** Relative mesiodistal widths (upper arch, mm) used to space the teeth along the arch. */
const POSITION_WIDTHS = [8.5, 6.5, 7.5, 7, 6.5, 10, 9, 8.5];

/** Precomputed dot positions of one arch (16 teeth) on a horseshoe curve, chart order (patient's right on the left). */
const ARCH_DOTS = (() => {
  const total = POSITION_WIDTHS.reduce((a, b) => a + b, 0);
  const dots: { x: number; y: number; r: number; type: ToothType; key: string }[] = [];
  for (const side of [-1, 1] as const) {
    let acc = 0;
    POSITION_WIDTHS.forEach((w, i) => {
      const t = (acc + w / 2) / total; // 0 at the midline → 1 at the back
      acc += w;
      const theta = t * (Math.PI * 0.56);
      dots.push({
        x: 50 + side * 37 * Math.sin(theta),
        y: 7 + 52 * (1 - Math.cos(theta)) * 0.92,
        r: 2.3 + w * 0.17,
        type: POSITION_TYPES[i],
        key: `${side}-${i}`,
      });
    });
  }
  return dots;
})();

function MiniArch({ type }: { type: ToothType }) {
  return (
    <svg className="tt__arch" viewBox="0 0 100 64" aria-hidden="true" focusable="false">
      <path
        d="M13 60 C 13 22, 30 6, 50 6 C 70 6, 87 22, 87 60"
        fill="none"
        stroke="rgba(255,255,255,0.07)"
        strokeWidth="9"
        strokeLinecap="round"
      />
      {ARCH_DOTS.map((d) => (
        <circle key={d.key} cx={d.x} cy={d.y} r={d.r} className={cx('tt__arch-dot', d.type === type && 'is-on')} />
      ))}
    </svg>
  );
}
