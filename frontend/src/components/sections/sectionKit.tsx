/**
 * Shared building blocks of the educational sections: scroll reveal, section heading, error state.
 */
import { createElement, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react';
import { CloudOff, RefreshCw } from 'lucide-react';
import { cx, useInView } from './sectionHooks';
import './sectionKit.css';

type RevealTag = 'div' | 'li' | 'header' | 'article' | 'section' | 'aside' | 'figure';

export interface RevealProps extends HTMLAttributes<HTMLElement> {
  as?: RevealTag;
  /** Stagger delay in ms (ignored with prefers-reduced-motion). */
  delay?: number;
}

/** Fades/slides its content in the first time it enters the viewport (uses the global `.reveal` classes). */
export function Reveal({ as = 'div', delay = 0, className, style, children, ...rest }: RevealProps) {
  const [ref, visible] = useInView<HTMLElement>();
  const mergedStyle: CSSProperties | undefined = delay ? { ...style, transitionDelay: `${delay}ms` } : style;
  return createElement(
    as,
    { ...rest, ref, className: cx('reveal sx-reveal', visible && 'is-visible', className), style: mergedStyle },
    children,
  );
}

export interface SectionHeadProps {
  /** Used for the heading id (`${id}-title`) — pair with aria-labelledby on the <section>. */
  id: string;
  eyebrow: string;
  title: ReactNode;
  lead: ReactNode;
  align?: 'left' | 'center';
  children?: ReactNode;
}

export function SectionHead({ id, eyebrow, title, lead, align = 'left', children }: SectionHeadProps) {
  return (
    <Reveal as="header" className={cx('section-head sx-head', align === 'center' && 'center')}>
      <span className="eyebrow">{eyebrow}</span>
      <h2 id={`${id}-title`} className="title-xl sx-head__title">
        {title}
      </h2>
      <p className="lead">{lead}</p>
      {children}
    </Reveal>
  );
}

export interface ErrorStateProps {
  /** What failed to load, e.g. „straturile dintelui”. */
  what: string;
  error?: Error;
  onRetry: () => void;
  retrying?: boolean;
  className?: string;
}

export function ErrorState({ what, error, onRetry, retrying, className }: ErrorStateProps) {
  return (
    <div className={cx('sx-error', className)} role="alert">
      <span className="sx-error__icon" aria-hidden="true">
        <CloudOff size={22} />
      </span>
      <p className="sx-error__title">Nu am putut încărca {what}.</p>
      {error?.message ? <p className="sx-error__msg">{error.message}</p> : null}
      <button type="button" className="btn btn-sm" onClick={onRetry} disabled={retrying}>
        <RefreshCw size={15} aria-hidden="true" className={cx(retrying && 'sx-spin')} />
        Reîncearcă
      </button>
    </div>
  );
}
