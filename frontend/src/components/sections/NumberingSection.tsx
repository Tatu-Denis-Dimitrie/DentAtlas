/**
 * NumberingSection (#numbering): FDI / Universal / Palmer explained, a system switch bound
 * to store.numbering, the large interactive Odontogram (click ⇒ detail drawer) and a "decoder" that translates the
 * hovered / last clicked tooth into all three systems. docs/SPEC.md §5.5 item 6.
 */
import { useEffect, useMemo, useState, type CSSProperties, type SyntheticEvent } from 'react';
import { ArrowUpRight, Filter, MousePointerClick, RotateCw, X } from 'lucide-react';
import { useOverview, useTeeth } from '../../api/hooks';
import Odontogram from '../explorer/Odontogram';
import { NUMBERING_LABELS, TYPE_LABELS, locationLabel } from '../../lib/teeth';
import { store, useAppStore } from '../../state/store';
import { TYPE_COLORS } from '../../three/palette';
import type { Dentition, NumberingSystem, NumberingSystemInfo, Tooth } from '../../types';
import PalmerGlyph from './PalmerGlyph';
import { ErrorState, Reveal, SectionHead } from './sectionKit';
import { cx } from './sectionHooks';
import './NumberingSection.css';

type CSSVars = CSSProperties & Record<`--${string}`, string | number>;

const SYSTEMS: readonly NumberingSystem[] = ['fdi', 'universal', 'palmer'];

const SYSTEM_TAGS: Record<NumberingSystem, string> = {
  fdi: 'International standard · used in most countries',
  universal: 'The US standard',
  palmer: 'Classic notation · orthodontics',
};

const DENTITIONS: readonly { key: Dentition; label: string; count: number }[] = [
  { key: 'permanent', label: 'Permanent', count: 32 },
  { key: 'primary', label: 'Primary', count: 20 },
];

/** Quadrant (1–4) → position seen from the patient, used in captions. */
const QUADRANT_PLACE: Record<number, string> = {
  1: 'upper right',
  2: 'upper left',
  3: 'lower left',
  4: 'lower right',
};

/** Default decoded tooth: the upper right first molar (the example used by every system card). */
const DEFAULT_FDI: Record<Dentition, number> = { permanent: 16, primary: 54 };

const baseQuadrant = (q: number) => ((q - 1) % 4) + 1;

function fdiFromEvent(e: SyntheticEvent): number | null {
  const el = (e.target as Element | null)?.closest?.('[data-fdi]');
  const n = Number(el?.getAttribute('data-fdi'));
  return Number.isInteger(n) && n > 0 ? n : null;
}

export default function NumberingSection() {
  const overview = useOverview();
  const dentition = useAppStore((s) => s.dentition);
  const numbering = useAppStore((s) => s.numbering);
  const typeFilter = useAppStore((s) => s.typeFilter);
  const hoveredFdi = useAppStore((s) => s.hoveredFdi);
  const teethRes = useTeeth(dentition);
  const teeth = teethRes.data;

  const byFdi = useMemo(() => new Map((teeth ?? []).map((t) => [t.fdi, t])), [teeth]);
  const [pinned, setPinned] = useState<number | null>(null);

  // Hovering anywhere (arch, odontogram…) updates the decoder; the last tooth stays when the pointer leaves.
  useEffect(() => {
    if (hoveredFdi != null && byFdi.has(hoveredFdi)) setPinned(hoveredFdi);
  }, [hoveredFdi, byFdi]);

  const decodedFdi =
    hoveredFdi != null && byFdi.has(hoveredFdi)
      ? hoveredFdi
      : pinned != null && byFdi.has(pinned)
        ? pinned
        : DEFAULT_FDI[dentition];
  const decoded = byFdi.get(decodedFdi);

  const systems = overview.data
    ? SYSTEMS.map((key) => overview.data!.numberingSystems.find((s) => s.key === key)).filter(
        (s): s is NumberingSystemInfo => !!s,
      )
    : undefined;

  const pin = (e: SyntheticEvent) => {
    const fdi = fdiFromEvent(e);
    if (fdi != null && byFdi.has(fdi)) setPinned(fdi);
  };

  return (
    <section id="numbering" className="section num" aria-labelledby="numbering-title">
      <div className="sx-ambient num__ambient" aria-hidden="true" />
      <div className="container sx-rel">
        <SectionHead
          id="numbering"
          eyebrow="Numbering"
          title={
            <>
              Numbering <span className="gradient-text">systems</span>
            </>
          }
          lead="Dentists don’t say “the upper right molar”, they say “16”. There are three main tooth numbering systems: pick your favorite and explore the odontogram to see how each tooth translates from one system to another."
        />

        {/* ---- The three systems ---- */}
        {systems ? (
          <ul className="num__systems">
            {systems.map((info, i) => (
              <Reveal as="li" key={info.key} delay={i * 90} className="num__sys-item">
                <SystemCard info={info} active={numbering === info.key} />
              </Reveal>
            ))}
          </ul>
        ) : overview.error ? (
          <ErrorState
            what="the numbering systems"
            error={overview.error}
            onRetry={overview.reload}
            retrying={overview.loading}
            className="num__systems-error"
          />
        ) : (
          <ul className="num__systems" aria-busy="true" aria-label="Loading the numbering systems">
            {SYSTEMS.map((k) => (
              <li key={k} className="num__sys-item">
                <div className="num__sys num__sys--skeleton" aria-hidden="true">
                  <div className="skeleton num__sk-line" style={{ width: '45%', height: 22 }} />
                  <div className="skeleton num__sk-line" style={{ width: '92%' }} />
                  <div className="skeleton num__sk-line" style={{ width: '80%' }} />
                  <div className="skeleton num__sk-example" />
                </div>
              </li>
            ))}
          </ul>
        )}

        {/* ---- Interactive lab: switches + odontogram + decoder ---- */}
        <Reveal className="num__lab">
          <div className="num__toolbar">
            <div className="num__control">
              <span className="num__control-label" id="num-system-label">
                System
              </span>
              <div className="segmented" role="group" aria-labelledby="num-system-label">
                {SYSTEMS.map((key) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={numbering === key}
                    onClick={() => store.setNumbering(key)}
                  >
                    {NUMBERING_LABELS[key].short}
                  </button>
                ))}
              </div>
            </div>
            <div className="num__control">
              <span className="num__control-label" id="num-dentition-label">
                Dentition
              </span>
              <div className="segmented" role="group" aria-labelledby="num-dentition-label">
                {DENTITIONS.map((d) => (
                  <button
                    key={d.key}
                    type="button"
                    aria-pressed={dentition === d.key}
                    onClick={() => store.setDentition(d.key)}
                  >
                    {d.label}
                    <span className="num__count" aria-hidden="true">
                      {d.count}
                    </span>
                    <span className="visually-hidden"> ({d.count} teeth)</span>
                  </button>
                ))}
              </div>
            </div>
            {typeFilter !== 'all' ? (
              <button
                type="button"
                className="chip is-active num__filter"
                onClick={() => store.setTypeFilter('all')}
                style={{ '--tc': TYPE_COLORS[typeFilter] } as CSSVars}
              >
                <Filter size={13} aria-hidden="true" />
                {TYPE_LABELS[typeFilter].plural}
                <X size={14} aria-hidden="true" />
                <span className="visually-hidden">: remove the filter</span>
              </button>
            ) : null}
          </div>

          <div className="num__chart">
            {teeth && teeth.length > 0 ? (
              // The Odontogram scales itself and writes store.hoveredFdi on hover/focus; the delegated handlers
              // below only keep the decoder in sync if that ever changes.
              <div className="num__odo" onPointerOver={pin} onFocus={pin}>
                <Odontogram
                  teeth={teeth}
                  size="lg"
                  className="num__odontogram"
                  onSelect={(fdi) => {
                    setPinned(fdi);
                    store.selectTooth(fdi);
                  }}
                />
              </div>
            ) : teethRes.error ? (
              <ErrorState what="the teeth" error={teethRes.error} onRetry={teethRes.reload} retrying={teethRes.loading} />
            ) : (
              <div className="num__chart-skeleton" aria-busy="true" aria-label="Loading the odontogram">
                <div className="skeleton" />
                <div className="skeleton" />
              </div>
            )}
            <p className="num__hint">
              <MousePointerClick size={15} aria-hidden="true" />
              Click a tooth for its full profile: layers, roots, eruption and 3D model.
            </p>
          </div>

          <div className="num__bottom">
            <Decoder tooth={decoded} numbering={numbering} />
            <QuadrantLegend active={decoded ? baseQuadrant(decoded.quadrant) : null} primary={dentition === 'primary'} />
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------------------------------------ */

function SystemCard({ info, active }: { info: NumberingSystemInfo; active: boolean }) {
  return (
    <article className={cx('num__sys', active && 'is-active')} aria-labelledby={`system-${info.key}`}>
      <header className="num__sys-head">
        <h3 id={`system-${info.key}`} className="num__sys-name">
          {info.name}
        </h3>
        {active ? (
          <span className="num__sys-active">
            <span className="visually-hidden">System </span>active
          </span>
        ) : null}
      </header>
      <p className="num__sys-tag">{SYSTEM_TAGS[info.key]}</p>
      <p className="num__sys-desc">{info.description}</p>
      <div className="num__sys-example">
        <span className="num__sys-example-label">Upper right first molar</span>
        <span className="num__sys-example-value">
          {info.key === 'palmer' ? <PalmerGlyph palmer={info.example} /> : info.example}
        </span>
      </div>
    </article>
  );
}

/* ------------------------------------------------------------------------------------------------ */

function Decoder({ tooth, numbering }: { tooth: Tooth | undefined; numbering: NumberingSystem }) {
  if (!tooth) {
    return (
      <div className="num__decoder num__decoder--empty" aria-hidden="true">
        <div className="skeleton num__sk-line" style={{ width: '60%', height: 22 }} />
        <div className="num__tiles">
          <div className="skeleton num__sk-tile" />
          <div className="skeleton num__sk-tile" />
          <div className="skeleton num__sk-tile" />
        </div>
      </div>
    );
  }

  const primary = tooth.dentition === 'primary';
  const place = QUADRANT_PLACE[baseQuadrant(tooth.quadrant)];
  const fdi = String(tooth.fdi);
  const palmerValue = tooth.palmer.replace(/[┘└┐┌]/g, '');
  const typeColor = TYPE_COLORS[tooth.type];

  return (
    <div className="num__decoder" style={{ '--tc': typeColor } as CSSVars}>
      <div className="num__decoder-head">
        <div className="num__decoder-titles">
          <p className="num__decoder-kicker">Decoder</p>
          <h3 className="num__decoder-name">{tooth.name}</h3>
          <p className="num__decoder-meta">
            <span className="num__type-dot" aria-hidden="true" />
            {TYPE_LABELS[tooth.type].singular}
            <span aria-hidden="true">·</span>
            {locationLabel(tooth)}
            {tooth.popularName ? (
              <>
                <span aria-hidden="true">·</span>
                <em>{tooth.popularName}</em>
              </>
            ) : null}
          </p>
        </div>
        <button type="button" className="btn btn-sm num__open" onClick={() => store.selectTooth(tooth.fdi)}>
          Open profile
          <ArrowUpRight size={14} aria-hidden="true" />
        </button>
      </div>

      <dl className="num__tiles">
        <div className={cx('num__tile', numbering === 'fdi' && 'is-active')}>
          <dt>FDI</dt>
          <dd className="num__tile-value num__fdi">
            <span className="visually-hidden">{fdi}</span>
            <span className="num__fdi-q" aria-hidden="true">
              {fdi[0]}
            </span>
            <span className="num__fdi-p" aria-hidden="true">
              {fdi.slice(1)}
            </span>
          </dd>
          <dd className="num__tile-caption">
            <span className="num__cap-q">quadrant {tooth.quadrant}</span> ·{' '}
            <span className="num__cap-p">position {tooth.position}</span>
          </dd>
        </div>
        <div className={cx('num__tile', numbering === 'universal' && 'is-active')}>
          <dt>Universal</dt>
          <dd className="num__tile-value">{tooth.universal}</dd>
          <dd className="num__tile-caption">
            {primary ? `letter ${tooth.universal} of A–T` : `no. ${tooth.universal} of 32`}
          </dd>
        </div>
        <div className={cx('num__tile', numbering === 'palmer' && 'is-active')}>
          <dt>Palmer</dt>
          <dd className="num__tile-value">
            <PalmerGlyph palmer={tooth.palmer} />
          </dd>
          <dd className="num__tile-caption">
            {primary ? `letter ${palmerValue}` : `position ${palmerValue}`} · {place}
          </dd>
        </div>
      </dl>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------ */

const QUAD_CELLS = [
  { q: 1, side: 'right', jaw: 'upper' },
  { q: 2, side: 'left', jaw: 'upper' },
  { q: 4, side: 'right', jaw: 'lower' },
  { q: 3, side: 'left', jaw: 'lower' },
] as const;

function QuadrantLegend({ active, primary }: { active: number | null; primary: boolean }) {
  return (
    <div className="num__legend">
      <p className="num__decoder-kicker">Quadrants</p>
      <div className="num__legend-body">
        <div
          className="num__quads"
          role="img"
          aria-label="FDI quadrants seen from the front of the patient: 1 upper right, 2 upper left, 3 lower left, 4 lower right; 5, 6, 7 and 8 for primary teeth."
        >
          {QUAD_CELLS.map((c) => (
            <div key={c.q} className={cx('num__quad', active === c.q && 'is-on', `num__quad--${c.q}`)}>
              <span className="num__quad-n">{primary ? c.q + 4 : c.q}</span>
              <span className="num__quad-alt">/ {primary ? c.q : c.q + 4}</span>
              <span className="num__quad-label">
                {c.jaw} {c.side}
              </span>
            </div>
          ))}
          <span className="num__quads-center" aria-hidden="true">
            <RotateCw size={14} />
          </span>
        </div>
        <p className="num__legend-text">
          Quadrants are numbered clockwise, facing the patient: <strong>1–4</strong> for permanent teeth and{' '}
          <strong>5–8</strong> for primary teeth. The second FDI digit gives the position from the midline, from{' '}
          <strong>1</strong> (central incisor) to <strong>8</strong> (wisdom tooth).
        </p>
      </div>
    </div>
  );
}
