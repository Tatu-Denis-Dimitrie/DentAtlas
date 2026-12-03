/**
 * Hand-drawn SVG silhouettes of the four tooth types (crown up, roots down), shared viewBox 0 0 120 240
 * so that they are drawn at the same scale:
 *  - incisor: maxillary central incisor, labial view (chisel-shaped crown, single conical root)
 *  - canine: maxillary canine, labial view (single pointed cusp, the longest root)
 *  - premolar: maxillary first premolar, proximal view (buccal + palatal cusp, root bifurcated apically)
 *  - molar: maxillary first molar, buccal view (two buccal cusps, palatal cusp behind, three roots)
 * With `xray` (or when the parent sets `.is-xray` / hovers, see ToothTypesSection.css) the enamel cap, dentin,
 * pulp and nerve strands are revealed.
 */
import { useId } from 'react';
import type { ToothType } from '../../types';
import './ToothSilhouette.css';

interface Shape {
  crown: string;
  root: string;
  pulp: string;
  /** Thin nerve strands running through the canals into the pulp chamber. */
  nerves: string;
  highlight: string;
  cej: string;
  /** Molar only: palatal cusp peeking behind the buccal cusps. */
  back?: string;
  /** Molar only: palatal root behind the two buccal roots. */
  rootBack?: string;
}

const SHAPES: Record<ToothType, Shape> = {
  incisor: {
    crown:
      'M36 94C31 76 27.5 52 28 32C28.3 22 30 16.5 35.5 15.5C50 14 70 14.5 84.5 16.5C90 17.5 92.5 22 92.5 30C92.5 50 89 76 84 94C77 101 68.5 104.5 60 104.5C51.5 104.5 43 101 36 94Z',
    root: 'M37 88C37 120 44 165 52 203C55 217 58 225 61 226C64 225 66.5 217 69 203C76 165 83 120 83 88Z',
    pulp: 'M59 219C57.5 195 55 160 53 128C51.5 108 49 84 48.5 66C48.3 58 50 54 52 57C53.5 59.5 55 57 56.5 54C58.5 51 62 51 64 54C65.5 57 67 59.5 68.5 57C70.5 54 72.2 58 72 66C71.5 84 69 108 67.5 128C65.5 160 63.5 195 62.5 219C62 222 59.5 222 59 219Z',
    nerves: 'M60.7 218C59.6 185 57.6 140 57.8 110C58 92 59.6 76 60.2 62M58.2 104C55 90 52.4 74 51.8 63M62.4 104C65.4 90 68 74 68.6 63',
    highlight: 'M42 30C44 23 54 21 58 25C60 40 56 70 49 88C44 76 40 50 42 30Z',
    cej: 'M36 94C43 101 51.5 104.5 60 104.5C68.5 104.5 77 101 84 94',
  },
  canine: {
    crown:
      'M39 97C34 80 30 62 30.5 46C30.7 41 32.5 38 35.5 35.5C43 29 51 19 56 12C57.2 10.4 59.2 10.2 60.6 11.6C68 20 78 32 86.5 39.5C89.5 42.5 91 46 90.5 52C90 68 86 84 81 97C74.5 102.5 67.5 105 60 105C52.5 105 45.5 102.5 39 97Z',
    root: 'M40 92C40 128 46 178 54 222C56 231 58.5 236 61 236.5C63.5 236 65.5 231 67 222C75 178 80.5 128 80.5 92Z',
    pulp: 'M59.5 228C58 200 55.5 160 54 126C53 104 53 80 55.5 60C56.5 52 58.5 46 60 44C61.5 46 63.5 52 64.5 60C67 80 67 104 66 126C64.5 160 62.5 200 61.5 228C61.2 231 59.8 231 59.5 228Z',
    nerves: 'M60.5 227C59.6 190 58.4 150 58.8 118C59.2 98 59.8 82 60 70M60 70C58.6 64 58 58 58.3 52M60 70C61.4 64 62 58 61.7 52',
    highlight: 'M43 44C46 36 53 27 57 23C60 36 58 66 51 89C45 77 41 56 43 44Z',
    cej: 'M39 97C45.5 102.5 52.5 105 60 105C67.5 105 74.5 102.5 81 97',
  },
  premolar: {
    crown:
      'M32 98C26 84 23.5 66 24.5 50C25.5 38 31 26 37.5 17C39.5 14 43.5 13.5 45.5 16.5C49.5 23 53.5 31 58 34C60.5 35.5 63 35 65.5 33C69 29.5 72.5 25 76 22.5C78 21 81 21.5 82.5 23.5C89 32 94.5 46 94 60C93.5 76 92 88 88 98C79.5 103.5 70 106 60 106C50 106 40.5 103.5 32 98Z',
    root: 'M33 92C32 115 33.5 140 37 165C39.5 185 42.5 203 46 215C47.5 220.5 53.5 220.5 54.5 215C56 200 57 182 58.5 166C59 161 62.5 161 63 166C64.5 182 65.5 200 67 213C68 218.5 74 218.5 75.5 213.5C79 200 83 185 85 165C87.5 140 88.5 115 87 92Z',
    pulp: 'M51.5 207C50.2 190 49 166 49.5 146C50 126 49.3 106 48.6 90C48 78 48.6 67 50.4 59C51.3 55.4 53.6 55.4 54.6 59C56 64.5 58.4 67.5 61 67.5C63.6 67.5 65.4 65 66.7 61.5C68 58.2 70.3 58.2 71.2 61.6C72.5 68 72.6 78 71.8 90C71 106 70.5 126 70.2 146C69.9 165 69 187 68.2 204C67.9 207.5 65.6 207.5 65.3 204C64.6 190 63.8 176 62.3 163.5C61.8 160 59.2 160 58.7 163.5C57 176 56 191 55.3 207C55 210.5 51.8 210.5 51.5 207Z',
    nerves: 'M53.4 206C52.6 185 52 165 52.4 146C52.8 125 53 105 52.8 90C52.6 78 52.4 68 52.6 62M66.8 204C67.6 185 68.2 165 67.8 146C67.4 125 67.4 105 67.8 90C68.2 80 68.6 72 68.8 64M53 96C57 91 63.6 91 67.6 96',
    highlight: 'M34 46C35 34 39 26 42 22C45 30 45 58 41 86C36 74 33.5 58 34 46Z',
    cej: 'M32 98C40.5 103.5 50 106 60 106C70 106 79.5 103.5 88 98',
  },
  molar: {
    crown:
      'M23 99C16.5 86 13.5 68 15 52C16 41 19.5 31 25.5 25C28.5 22 33 21.5 36.5 22.5C41 23.5 44.5 26.5 47.5 31C50 34.5 54.5 36.5 58.5 36C62.5 35.5 66 33 68.5 29C71.5 24.5 76 22 81 22C87 22 92.5 25.5 96.5 31.5C102 40 105 54 104.5 66C104 80 100 91 96 99C84 105 72 107 60 107C48 107 35 105 23 99Z',
    root: 'M25 92C23.5 110 22 128 22.5 146C23 168 25.5 190 30 206C31.5 212 37 213 38.5 207C40.5 192 41.5 172 44 155C46 143 51 136 57 135C63 134.5 69 139 72 148C75.5 162 76.5 180 78.5 198C79.5 204 85 205 86.5 199C91.5 182 95 160 96 140C97 122 96.5 106 95 92Z',
    pulp: 'M35 198C33.5 185 33 168 34 152C35 140 37 128 39 118C40 110 40 100 38.5 90C37.5 80 38 70 40 63C41 59 44 59 45.5 63C47.5 68 52 71 60 71C68 71 72.5 68 74.5 63C76 59 79 59 80 63C82 70 82.5 80 81.5 90C80 100 80 110 81 118C83 128 85 140 86 152C87 168 86.5 185 85 196C84.6 199 81.9 199 81.5 196C80.5 182 79 166 76.5 152C73.5 136 67.5 128 60 128C52.5 128 46.5 136 43.5 152C41 166 39.5 182 38.5 198C38.2 201 35.3 201 35 198Z',
    nerves: 'M36.8 197C36 180 36.4 160 38.6 146C40.4 132 43.4 122 44.4 110C45 98 44 80 42.8 66M83.3 195C83.6 178 82.6 160 80.4 146C78.6 132 75.6 122 74.6 110C74 98 75 80 77.2 66M44.6 100C51 93.5 69 93.5 75.4 100',
    highlight: 'M22 50C23 40 27 32 31 29C34 38 34 62 30 86C24 76 21.5 62 22 50Z',
    cej: 'M23 99C35 105 48 107 60 107C72 107 84 105 96 99',
    back: 'M41 44C44 25 51.5 17 60 17C68.5 17 76 25 79 44Z',
    rootBack: 'M46 118C47 150 51 185 56 214C57.5 222 62.5 222 64 214C68.5 185 72.5 150 73.5 118Z',
  },
};

export interface ToothSilhouetteProps {
  type: ToothType;
  /** Force the x-ray (inner structure) look. */
  xray?: boolean;
  className?: string;
}

export default function ToothSilhouette({ type, xray = false, className }: ToothSilhouetteProps) {
  const s = SHAPES[type];
  // useId() may contain characters that are awkward inside url(#…) references.
  const uid = `ts${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const ref = (name: string) => `url(#${uid}-${name})`;

  return (
    <svg
      className={['tsil', xray ? 'is-xray' : '', className ?? ''].filter(Boolean).join(' ')}
      viewBox="0 0 120 240"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={`${uid}-crown`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fffdf8" />
          <stop offset="0.55" stopColor="#f5eddd" />
          <stop offset="1" stopColor="#e4d3b2" />
        </linearGradient>
        <linearGradient id={`${uid}-root`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ecdcb6" />
          <stop offset="0.55" stopColor="#d8bd88" />
          <stop offset="1" stopColor="#bf9f66" />
        </linearGradient>
        <linearGradient id={`${uid}-shade`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#3b2a10" stopOpacity="0.32" />
          <stop offset="0.28" stopColor="#3b2a10" stopOpacity="0" />
          <stop offset="0.6" stopColor="#3b2a10" stopOpacity="0" />
          <stop offset="1" stopColor="#3b2a10" stopOpacity="0.4" />
        </linearGradient>
        <linearGradient id={`${uid}-dentin`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f3d9a2" />
          <stop offset="1" stopColor="#dcb56f" />
        </linearGradient>
        <linearGradient id={`${uid}-pulp`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff8f9c" />
          <stop offset="1" stopColor="#d9445a" />
        </linearGradient>
        <clipPath id={`${uid}-cclip`}>
          <path d={s.crown} />
        </clipPath>
        <clipPath id={`${uid}-rclip`}>
          <path d={s.root} />
        </clipPath>
        <filter id={`${uid}-soft`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2.2" />
        </filter>
        <filter id={`${uid}-glow`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="1.2" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {s.rootBack ? (
        <g className="tsil__back">
          <path d={s.rootBack} fill={ref('root')} />
          <path d={s.rootBack} fill="#2a1d08" opacity="0.2" />
        </g>
      ) : null}
      {s.back ? (
        <g className="tsil__back">
          <path d={s.back} fill="#eee4cf" />
          <path d={s.back} fill="#2a1d08" opacity="0.12" />
        </g>
      ) : null}

      {/* Root: cementum surface, dentin core revealed in x-ray mode */}
      <path d={s.root} fill={ref('root')} />
      <path d={s.root} fill={ref('shade')} />
      <g className="tsil__xr" clipPath={ref('rclip')}>
        <path d={s.root} fill={ref('dentin')} transform="translate(60 92) scale(0.86 0.985) translate(-60 -92)" />
      </g>

      {/* Crown: enamel surface, dentin core revealed in x-ray mode */}
      <path d={s.crown} fill={ref('crown')} />
      <path d={s.crown} fill={ref('shade')} />
      <g className="tsil__xr" clipPath={ref('cclip')}>
        <path d={s.crown} fill={ref('dentin')} transform="translate(60 104) scale(0.8 0.85) translate(-60 -104)" />
      </g>
      <path d={s.cej} fill="none" stroke="#8a6a3a" strokeOpacity="0.35" strokeWidth="0.9" />

      {/* Pulp + nerves */}
      <g className="tsil__xr">
        <path d={s.pulp} fill={ref('pulp')} />
        <path
          d={s.nerves}
          fill="none"
          stroke="#ffd54a"
          strokeWidth="1.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          filter={ref('glow')}
        />
      </g>

      <path className="tsil__shine" d={s.highlight} fill="#ffffff" opacity="0.7" filter={ref('soft')} />
    </svg>
  );
}
