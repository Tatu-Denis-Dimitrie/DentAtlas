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
import { roCount } from '../ui/ro';
import { cx } from '../ui/cx';

const CATEGORY_LABEL = { hard: 'Țesut dur', soft: 'Țesut moale', support: 'Susținere' } as const;

const PRESETS: { label: string; apply: () => void; match: (l: Record<LayerKey, boolean>) => boolean }[] = [
  { label: 'Toate straturile', apply: () => store.resetLayers(), match: (l) => LAYER_KEYS.every((k) => l[k]) },
  {
    label: 'Doar țesuturile dure',
    apply: () => store.showOnlyLayers(['cementum', 'enamel', 'dentin']),
    match: (l) => LAYER_KEYS.every((k) => l[k] === ['cementum', 'enamel', 'dentin'].includes(k)),
  },
  {
    label: 'Pulpă, nervi și vase',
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
          Straturi anatomice
        </h3>
        <span className="dcard__meta">{LAYER_KEYS.filter((k) => layers[k]).length} / 9 vizibile</span>
      </div>
      <div className="dlayers__presets" role="group" aria-label="Presetări de straturi">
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
                  aria-label={`${visible ? 'Ascunde' : 'Arată'} stratul ${name}`}
                  title={visible ? 'Ascunde stratul' : 'Arată stratul'}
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
                    <p className="muted">Se încarcă descrierea…</p>
                  )}
                  {note && (
                    <div className="dlayer__note">
                      <span className="dlayer__note-title">La acest dinte{note.thickness ? ` · ${note.thickness}` : ''}</span>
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
    { label: 'Erupție', value: tooth.eruption },
    { label: 'Formarea rădăcinii', value: tooth.rootCompletion },
    ...(tooth.exfoliation ? [{ label: 'Exfoliere (cade)', value: tooth.exfoliation }] : []),
  ];

  return (
    <>
      <p className="dinfo__desc">{tooth.description}</p>

      <Card icon={<Ruler size={16} />} title="Dimensiuni">
        <div className="dims">
          <div className="dims__bar" aria-hidden="true">
            <span className="dims__crown" style={{ height: `${crownPct}%` }} />
            <span className="dims__root" style={{ height: `${100 - crownPct}%` }} />
          </div>
          <dl className="dims__grid">
            <div>
              <dt>Coroană</dt>
              <dd>{mm(d.crownHeight)}</dd>
            </div>
            <div>
              <dt>Rădăcină</dt>
              <dd>{mm(d.rootLength)}</dd>
            </div>
            <div>
              <dt>Lungime totală</dt>
              <dd>{mm(d.totalLength)}</dd>
            </div>
            <div>
              <dt>Mezio-distal</dt>
              <dd>
                {mm(d.mesiodistal)} <small>· colet {mm(d.mesiodistalCervical)}</small>
              </dd>
            </div>
            <div>
              <dt>Vestibulo-oral</dt>
              <dd>
                {mm(d.buccolingual)} <small>· colet {mm(d.buccolingualCervical)}</small>
              </dd>
            </div>
          </dl>
        </div>
      </Card>

      <Card icon={<Spline size={16} />} title="Rădăcini și canale">
        <div className="dfacts">
          <span className="dfact">
            <strong>{roCount(tooth.roots.count, 'rădăcină', 'rădăcini')}</strong>
            {tooth.roots.count > 1 && <small>{tooth.roots.names.join(', ')}</small>}
          </span>
          <span className="dfact">
            <strong>{tooth.roots.canals}</strong>
            <small>{tooth.roots.typicalCanals === 1 ? 'canal radicular' : 'canale radiculare'}</small>
          </span>
        </div>
        <p>{tooth.roots.description}</p>
      </Card>

      <Card icon={<Triangle size={16} />} title={tooth.cusps.count > 0 ? 'Cuspizi' : 'Margine incizală'}>
        {tooth.cusps.count > 0 && (
          <ul className="dtags" aria-label="Cuspizi">
            {tooth.cusps.names.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        )}
        <p>{tooth.cusps.description}</p>
      </Card>

      <Card icon={<CalendarClock size={16} />} title="Cronologie">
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

      <Card icon={<Activity size={16} />} title="Funcții">
        <ul className="dlist">
          {tooth.functions.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      </Card>

      <Card icon={<Stethoscope size={16} />} title="Note clinice">
        <ul className="dlist dlist--clinical">
          {tooth.clinicalNotes.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      </Card>

      <Card icon={<Lightbulb size={16} />} title="Știai că?" className="dcard--fact">
        <p>{tooth.funFact}</p>
      </Card>

      <p className="dinfo__disclaimer">Conținut educațional — nu înlocuiește consultul medical de specialitate.</p>
    </>
  );
}
