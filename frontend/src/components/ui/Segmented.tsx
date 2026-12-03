import { useRef, type KeyboardEvent, type ReactNode } from 'react';
import { cx } from './cx';
import { useSlidingIndicator } from './useSlidingIndicator';
import './Segmented.css';

export interface SegmentedOption<T extends string> {
  value: T;
  label: ReactNode;
  icon?: ReactNode;
  /** Small trailing figure, e.g. a count ("32"). */
  meta?: ReactNode;
  disabled?: boolean;
  /** Accessible name when the visible label is abbreviated or icon-only. */
  ariaLabel?: string;
  /** Native tooltip. */
  title?: string;
}

export interface SegmentedProps<T extends string> {
  options: readonly SegmentedOption<T>[];
  value: T | null;
  onChange: (value: T) => void;
  /** Accessible name of the group (Romanian). */
  ariaLabel: string;
  size?: 'sm' | 'md';
  /** Options share the full width equally. */
  stretch?: boolean;
  /**
   * 'radio' (default): exclusive choice — radiogroup semantics, roving tabindex, arrow keys change the value.
   * 'buttons': a group of buttons with aria-pressed; every click calls onChange (even on the active option),
   * useful for "re-trigger" actions such as camera presets.
   */
  kind?: 'radio' | 'buttons';
  className?: string;
  id?: string;
}

/** Pill-shaped segmented control with a sliding highlight. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  size = 'md',
  stretch = false,
  kind = 'radio',
  className,
  id,
}: SegmentedProps<T>) {
  const ref = useRef<HTMLDivElement>(null);
  const optionsKey = options.map((o) => `${o.value}:${o.disabled ? 1 : 0}`).join('|');
  const thumb = useSlidingIndicator(ref, '[data-active="true"]', [value, optionsKey, size]);
  const enabled = options.filter((o) => !o.disabled);
  const hasActive = options.some((o) => o.value === value && !o.disabled);

  const focusValue = (v: T) => {
    const el = ref.current?.querySelector<HTMLElement>(`[data-value="${CSS.escape(v)}"]`);
    el?.focus();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (kind !== 'radio' || enabled.length === 0) return;
    const idx = Math.max(
      0,
      enabled.findIndex((o) => o.value === value),
    );
    let next: number;
    switch (e.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        next = (idx + 1) % enabled.length;
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        next = (idx - 1 + enabled.length) % enabled.length;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = enabled.length - 1;
        break;
      default:
        return;
    }
    e.preventDefault();
    e.stopPropagation();
    const opt = enabled[next];
    onChange(opt.value);
    focusValue(opt.value);
  };

  return (
    <div
      ref={ref}
      id={id}
      role={kind === 'radio' ? 'radiogroup' : 'group'}
      aria-label={ariaLabel}
      className={cx('ui-seg', `ui-seg--${size}`, stretch && 'ui-seg--stretch', className)}
      onKeyDown={onKeyDown}
    >
      {thumb && (
        <span
          className="ui-seg__thumb"
          aria-hidden="true"
          style={{ transform: `translate(${thumb.x}px, ${thumb.y}px)`, width: thumb.w, height: thumb.h }}
        />
      )}
      {options.map((o) => {
        const active = o.value === value;
        // Roving tabindex: the checked option, or the first enabled one when nothing is checked.
        const tabbable = hasActive ? active && !o.disabled : o === enabled[0];
        return (
          <button
            key={o.value}
            type="button"
            className="ui-seg__btn"
            data-value={o.value}
            data-active={active && !o.disabled ? 'true' : 'false'}
            role={kind === 'radio' ? 'radio' : undefined}
            aria-checked={kind === 'radio' ? active : undefined}
            aria-pressed={kind === 'buttons' ? active : undefined}
            aria-label={o.ariaLabel}
            title={o.title}
            tabIndex={kind === 'radio' ? (tabbable ? 0 : -1) : undefined}
            disabled={o.disabled}
            onClick={() => onChange(o.value)}
          >
            {o.icon && (
              <span className="ui-seg__icon" aria-hidden="true">
                {o.icon}
              </span>
            )}
            <span className="ui-seg__label">{o.label}</span>
            {o.meta != null && <span className="ui-seg__meta">{o.meta}</span>}
          </button>
        );
      })}
    </div>
  );
}
