import { useRef, type KeyboardEvent, type ReactNode } from 'react';
import { cx } from './cx';
import { useSlidingIndicator } from './useSlidingIndicator';
import './Tabs.css';

export interface TabItem<T extends string> {
  value: T;
  label: ReactNode;
  icon?: ReactNode;
}

export interface TabListProps<T extends string> {
  items: readonly TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Accessible name of the tab list (Romanian). */
  ariaLabel: string;
  /** Prefix for the generated tab / panel ids; must match the <TabPanel idBase>. */
  idBase: string;
  className?: string;
}

const tabDomId = (base: string, v: string) => `${base}-tab-${v}`;
const panelDomId = (base: string, v: string) => `${base}-panel-${v}`;

/** WAI-ARIA tab list with automatic activation (arrow keys / Home / End) and a sliding indicator. */
export function TabList<T extends string>({ items, value, onChange, ariaLabel, idBase, className }: TabListProps<T>) {
  const ref = useRef<HTMLDivElement>(null);
  const thumb = useSlidingIndicator(ref, '[aria-selected="true"]', [value, items.length]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const idx = items.findIndex((t) => t.value === value);
    let next: number;
    switch (e.key) {
      case 'ArrowRight':
        next = (idx + 1) % items.length;
        break;
      case 'ArrowLeft':
        next = (idx - 1 + items.length) % items.length;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = items.length - 1;
        break;
      default:
        return;
    }
    e.preventDefault();
    e.stopPropagation();
    const item = items[next];
    onChange(item.value);
    document.getElementById(tabDomId(idBase, item.value))?.focus();
  };

  return (
    <div ref={ref} role="tablist" aria-label={ariaLabel} className={cx('ui-tabs', className)} onKeyDown={onKeyDown}>
      {thumb && (
        <span
          className="ui-tabs__thumb"
          aria-hidden="true"
          style={{ transform: `translate(${thumb.x}px, ${thumb.y}px)`, width: thumb.w, height: thumb.h }}
        />
      )}
      {items.map((t) => {
        const selected = t.value === value;
        return (
          <button
            key={t.value}
            id={tabDomId(idBase, t.value)}
            type="button"
            role="tab"
            className="ui-tabs__tab"
            aria-selected={selected}
            aria-controls={selected ? panelDomId(idBase, t.value) : undefined}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(t.value)}
          >
            {t.icon && (
              <span className="ui-tabs__icon" aria-hidden="true">
                {t.icon}
              </span>
            )}
            {t.label}
          </button>
        );
      })}
    </div>
  );
}

export interface TabPanelProps {
  idBase: string;
  /** Value of the tab this panel belongs to. */
  value: string;
  className?: string;
  children: ReactNode;
}

export function TabPanel({ idBase, value, className, children }: TabPanelProps) {
  return (
    <div role="tabpanel" id={panelDomId(idBase, value)} aria-labelledby={tabDomId(idBase, value)} className={className}>
      {children}
    </div>
  );
}
