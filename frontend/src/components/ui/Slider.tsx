import { useId, type CSSProperties, type ReactNode } from 'react';
import { cx } from './cx';
import './Slider.css';

export interface SliderProps {
  /** Visible label (Romanian); also the accessible name. */
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  /** Formats the displayed value and aria-valuetext. */
  format?: (value: number) => string;
  icon?: ReactNode;
  /** Fill the track from the centre (for symmetric ranges such as −1…1). */
  centered?: boolean;
  /** Visually hide the label row (it stays available to screen readers). */
  hideLabel?: boolean;
  /** Optional captions under the track ends, e.g. ["Închisă", "Deschisă"]. */
  endLabels?: [string, string];
  className?: string;
}

/** Labelled range slider with a filled track and a live value readout. */
export function Slider({
  label,
  value,
  onChange,
  min = 0,
  max = 1,
  step = 0.01,
  disabled,
  format = (v) => String(v),
  icon,
  centered = false,
  hideLabel = false,
  endLabels,
  className,
}: SliderProps) {
  const id = useId();
  const pct = max === min ? 0 : ((value - min) / (max - min)) * 100;
  const from = centered ? Math.min(50, pct) : 0;
  const to = centered ? Math.max(50, pct) : pct;
  const text = format(value);
  return (
    <div className={cx('ui-slider', disabled && 'is-disabled', className)}>
      <div className={cx('ui-slider__head', hideLabel && 'visually-hidden')}>
        <label htmlFor={id} className="ui-slider__label">
          {icon && (
            <span className="ui-slider__icon" aria-hidden="true">
              {icon}
            </span>
          )}
          {label}
        </label>
        <output htmlFor={id} className="ui-slider__value" aria-hidden="true">
          {text}
        </output>
      </div>
      <input
        id={id}
        type="range"
        className="ui-slider__input"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        aria-valuetext={text}
        onChange={(e) => onChange(Number(e.currentTarget.value))}
        style={{ '--from': `${from}%`, '--to': `${to}%`, '--pct': `${pct}%` } as CSSProperties}
      />
      {endLabels && (
        <div className="ui-slider__ends" aria-hidden="true">
          <span>{endLabels[0]}</span>
          <span>{endLabels[1]}</span>
        </div>
      )}
    </div>
  );
}
