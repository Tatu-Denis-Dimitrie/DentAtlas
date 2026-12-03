import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cx } from './cx';
import './IconButton.css';

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  /** Accessible name (Romanian); also shown as the tooltip. */
  label: string;
  icon: ReactNode;
  /** Tooltip placement, or false for none. */
  tooltip?: 'top' | 'bottom' | 'left' | 'right' | false;
  /** Optional different tooltip text (defaults to `label`). */
  tooltipText?: string;
  variant?: 'surface' | 'ghost' | 'solid';
  size?: 'sm' | 'md' | 'lg';
}

/** Round icon-only button with an accessible name and a CSS tooltip. */
export function IconButton({
  label,
  icon,
  tooltip = 'bottom',
  tooltipText,
  variant = 'surface',
  size = 'md',
  className,
  type = 'button',
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      data-tooltip={tooltip ? (tooltipText ?? label) : undefined}
      data-tooltip-side={tooltip || undefined}
      className={cx('ui-iconbtn', `ui-iconbtn--${variant}`, `ui-iconbtn--${size}`, className)}
      {...rest}
    >
      <span className="ui-iconbtn__icon" aria-hidden="true">
        {icon}
      </span>
    </button>
  );
}
