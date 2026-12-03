import type { ReactNode } from 'react';
import { RefreshCw, TriangleAlert } from 'lucide-react';
import { cx } from './cx';
import { ErrorBoundary } from './ErrorBoundary';
import { isChunkLoadError } from './errors';
import './StateViews.css';

export interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  retryLabel?: string;
  compact?: boolean;
  className?: string;
}

/** Error message with a "Try again" button (docs/SPEC.md §5.3). */
export function ErrorState({
  title = 'Could not load the data',
  message,
  onRetry,
  retryLabel = 'Try again',
  compact = false,
  className,
}: ErrorStateProps) {
  return (
    <div role="alert" className={cx('ui-state', 'ui-state--error', compact && 'ui-state--compact', className)}>
      <span className="ui-state__icon" aria-hidden="true">
        <TriangleAlert />
      </span>
      <p className="ui-state__title">{title}</p>
      {message && <p className="ui-state__msg">{message}</p>}
      {onRetry && (
        <button type="button" className="btn btn-sm ui-state__retry" onClick={onRetry}>
          <RefreshCw size={14} aria-hidden="true" />
          {retryLabel}
        </button>
      )}
    </div>
  );
}

export interface LoadingStateProps {
  label?: string;
  className?: string;
  children?: ReactNode;
}

/** Centered spinner + label, announced politely to screen readers. */
export function LoadingState({ label = 'Loading…', className, children }: LoadingStateProps) {
  return (
    <div role="status" aria-live="polite" className={cx('ui-state', 'ui-state--loading', className)}>
      {children}
      <span className="ui-spinner" aria-hidden="true" />
      <p className="ui-state__msg">{label}</p>
    </div>
  );
}

/**
 * Error boundary preset for 3D/canvas widgets: shows a compact Romanian error with a retry button
 * (reloads the page when the lazy chunk itself failed to download).
 */
export function WidgetBoundary({
  children,
  resetKeys,
  title = 'The visualization could not be displayed',
  className,
}: {
  children: ReactNode;
  resetKeys?: readonly unknown[];
  title?: string;
  className?: string;
}) {
  return (
    <ErrorBoundary
      resetKeys={resetKeys}
      fallback={(error, reset) => (
        <ErrorState
          compact
          className={cx('ui-state--fill', className)}
          title={title}
          message={
            isChunkLoadError(error)
              ? 'The visualization files could not be downloaded. Check your connection and reload the page.'
              : 'Your browser may not support WebGL, or an unexpected error occurred.'
          }
          onRetry={isChunkLoadError(error) ? () => window.location.reload() : reset}
        />
      )}
    >
      {children}
    </ErrorBoundary>
  );
}
