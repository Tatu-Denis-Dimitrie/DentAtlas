import type { ReactNode } from 'react';
import { cx } from './cx';
import './Switch.css';

export interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Visible label (Romanian). */
  label: ReactNode;
  icon?: ReactNode;
  disabled?: boolean;
  /** Accessible name override (when the visible label is not descriptive enough). */
  ariaLabel?: string;
  title?: string;
  size?: 'sm' | 'md';
  className?: string;
}

/** Labelled on/off toggle (role="switch"). The whole pill is the click target. */
export function Switch({ checked, onChange, label, icon, disabled, ariaLabel, title, size = 'md', className }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      title={title}
      disabled={disabled}
      className={cx('ui-switch', `ui-switch--${size}`, checked && 'is-on', className)}
      onClick={() => onChange(!checked)}
    >
      {icon && (
        <span className="ui-switch__icon" aria-hidden="true">
          {icon}
        </span>
      )}
      <span className="ui-switch__label">{label}</span>
      <span className="ui-switch__track" aria-hidden="true">
        <span className="ui-switch__thumb" />
      </span>
    </button>
  );
}
