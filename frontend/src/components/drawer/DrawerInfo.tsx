/**
 * Right column of the tooth drawer: the anatomical layer list (visibility, highlight, details) and the info cards.
 */
import { useState, type CSSProperties, type ReactNode } from 'react';
import { Activity, CalendarClock, ChevronDown, Eye, EyeOff, Lightbulb, Ruler, Spline, Stethoscope, Triangle } from 'lucide-react';
import type { LayerKey, Tooth } from '../../types';
import { useLayerMap } from '../../api/hooks';
import { store, useAppStore } from '../../state/store';
import { mm } from '../../lib/teeth';
import { LAYER_CATEGORY, LAYER_COLORS, LAYER_KEYS, LAYER_LABELS } from '../../three/palette';
import { pluralize } from '../ui/plural';
import { cx } from '../ui/cx';

const CATEGORY_LABEL = { hard: 'Hard tissue', soft: 'Soft tissue', support: 'Support' } as const;

const PRESETS: { label: string; apply: () => void; match: (l: Record<LayerKey, boolean>) => boolean }[] = [
  { label: 'All layers', apply: () => store.resetLayers(), match: (l) => LAYER_KEYS.every((k) => l[k]) },
  {
    label: 'Hard tissues only',
    apply: () => store.showOnlyLayers(['cementum', 'enamel', 'dentin']),
    match: (l) => LAYER_KEYS.every((k) => l[k] === ['cementum', 'enamel', 'dentin'].includes(k)),
  },
  {
    label: 'Pulp, nerves and vessels',
    apply: () => store.showOnlyLayers(['pulp', 'vessels', 'nerves']),
    match: (l) => LAYER_KEYS.every((k) => l[k] === ['pulp', 'vessels', 'nerves'].includes(k)),
  },
];

export function LayerPanel({ tooth }: { tooth: Tooth }) {
  const layers = useAppStore((s) => s.layers);
  const active = useAppStore((s) => s.activeLayer);
  const layerMap = useLayerMap();
  const [open, setOpen] = useState<LayerKey | null>(null);
  const notes = new Map(tooth.layerNotes.map((n) => [n.layer, n]));

  return (
    <section className="dcard dlayers" aria-labelledby="dlayers-title">
      <div className="dcard__head">
        <h3 id="dlayers-title" className="dcard__title">
          Anatomical layers
        </h3>
        <span className="dcard__meta">{LAYER_KEYS.filter((k) => layers[k]).length} / 9 visible</span>
      </div>
      <div className="dlayers__presets" role="group" aria-label="Layer presets">
        {PRESETS.map((p) => (
          <button key={p.label} type="button" className="chip dlayers__preset" aria-pressed={p.match(layers)} onClick={p.apply}>
            {p.label}
          </button>
        ))}
      </div>
      <ul className="dlayers__list">
        {LAYER_KEYS.map((key) => {
          const info = layerMap?.[key];
          const note = notes.get(key);
          const expanded = open === key;
          const visible = layers[key];
          const name = info?.name ?? LAYER_LABELS[key];
          return (
            <li
              key={key}
              className={cx('dlayer', active === key && 'is-active', !visible && 'is-hidden', expanded && 'is-open')}
              style={{ '--c': LAYER_COLORS[key] } as CSSProperties}
              onMouseEnter={() => store.setActiveLayer(key)}
              onMouseLeave={() => store.getState().activeLayer === key && store.setActiveLayer(null)}
            >
              <div className="dlayer__row">
                <button
                  type="button"
                  className="dlayer__main"
                  aria-expanded={expanded}
                  aria-controls={`dlayer-${key}`}
                  onClick={() => setOpen(expanded ? null : key)}
                  onFocus={() => store.setActiveLayer(key)}
                >
                  <span className="dlayer__swatch" aria-hidden="true" />
                  <span className="dlayer__name">{name}</span>
                  <span className="dlayer__cat">{CATEGORY_LABEL[LAYER_CATEGORY[key]]}</span>
                  <ChevronDown className="dlayer__chev" size={16} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="dlayer__eye"
                  aria-pressed={visible}
                  aria-label={`${visible ? 'Hide' : 'Show'} the ${name.toLowerCase()} layer`}
                  title={visible ? 'Hide layer' : 'Show layer'}
                  onClick={() => store.toggleLayer(key)}
                >
                  {visible ? <Eye size={16} /> : <EyeOff size={16} />}
                </button>
              </div>
              {expanded && (
                <div id={`dlayer-${key}`} className="dlayer__body">
                  {info ? (
                    <>
                      {info.scientificName && <p className="dlayer__latin">{info.scientificName}</p>}
                      <p>{info.description || info.shortDescription}</p>
                    </>
                  ) : (
                    <p className="muted">Loading the description…</p>
                  )}
                  {note && (
                    <div className="dlayer__note">
                      <span className="dlayer__note-title">In this tooth{note.thickness ? ` · ${note.thickness}` : ''}</span>
                      <p>{note.note}</p>
                    </div>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Card({ icon, title, children, className }: { icon: ReactNode; title: string; children: ReactNode; className?: string }) {
  return (
    <section className={cx('dcard', className)}>
      <div className="dcard__head">
        <h3 className="dcard__title">
          <span className="dcard__icon" aria-hidden="true">
            {icon}
          </span>
          {title}
        </h3>
      </div>
      {children}
    </section>
  );
}

export function InfoCards({ tooth }: { tooth: Tooth }) {
  const d = tooth.dimensions;
  const crownPct = (d.crownHeight / (d.crownHeight + d.rootLength)) * 100;
  const timeline = [
    { label: 'Eruption', value: tooth.eruption },
    { label: 'Root completed', value: tooth.rootCompletion },
    ...(tooth.exfoliation ? [{ label: 'Shed', value: tooth.exfoliation }] : []),
  ];

  return (
    <>
      <p className="dinfo__desc">{tooth.description}</p>

      <Card icon={<Ruler size={16} />} title="Dimensions">
        <div className="dims">
          <div className="dims__bar" aria-hidden="true">
            <span className="dims__crown" style={{ height: `${crownPct}%` }} />
            <span className="dims__root" style={{ height: `${100 - crownPct}%` }} />
          </div>
          <dl className="dims__grid">
            <div>
              <dt>Crown</dt>
              <dd>{mm(d.crownHeight)}</dd>
            </div>
            <div>
              <dt>Root</dt>
              <dd>{mm(d.rootLength)}</dd>
            </div>
            <div>
              <dt>Total length</dt>
              <dd>{mm(d.totalLength)}</dd>
            </div>
            <div>
              <dt>Mesiodistal</dt>
              <dd>
                {mm(d.mesiodistal)} <small>· cervical {mm(d.mesiodistalCervical)}</small>
              </dd>
            </div>
            <div>
              <dt>Buccolingual</dt>
              <dd>
                {mm(d.buccolingual)} <small>· cervical {mm(d.buccolingualCervical)}</small>
              </dd>
            </div>
          </dl>
        </div>
      </Card>

      <Card icon={<Spline size={16} />} title="Roots and canals">
        <div className="dfacts">
          <span className="dfact">
            <strong>{pluralize(tooth.roots.count, 'root', 'roots')}</strong>
            {tooth.roots.count > 1 && <small>{tooth.roots.names.join(', ')}</small>}
          </span>
          <span className="dfact">
            <strong>{tooth.roots.canals}</strong>
            <small>{tooth.roots.typicalCanals === 1 ? 'root canal' : 'root canals'}</small>
          </span>
        </div>
        <p>{tooth.roots.description}</p>
      </Card>

      <Card icon={<Triangle size={16} />} title={tooth.cusps.count > 0 ? 'Cusps' : 'Incisal edge'}>
        {tooth.cusps.count > 0 && (
          <ul className="dtags" aria-label="Cusps">
            {tooth.cusps.names.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        )}
        <p>{tooth.cusps.description}</p>
      </Card>

      <Card icon={<CalendarClock size={16} />} title="Timeline">
        <ol className="dtime">
          {timeline.map((s, i) => (
            <li key={s.label} style={{ '--i': i } as CSSProperties}>
              <span className="dtime__dot" aria-hidden="true" />
              <span className="dtime__label">{s.label}</span>
              <strong className="dtime__value">{s.value}</strong>
            </li>
          ))}
        </ol>
      </Card>

      <Card icon={<Activity size={16} />} title="Functions">
        <ul className="dlist">
          {tooth.functions.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      </Card>

      <Card icon={<Stethoscope size={16} />} title="Clinical notes">
        <ul className="dlist dlist--clinical">
          {tooth.clinicalNotes.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      </Card>

      <Card icon={<Lightbulb size={16} />} title="Did you know?" className="dcard--fact">
        <p>{tooth.funFact}</p>
      </Card>

      <p className="dinfo__disclaimer">Educational content, not a substitute for professional medical advice.</p>
    </>
  );
}
