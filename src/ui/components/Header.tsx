import type { ReactNode } from 'react';
import { t } from '../../i18n';
import { goBack } from '../router';
import { Icon } from './Icon';

export function Header({
  title,
  backTo,
  onBack,
  children,
}: {
  title: ReactNode;
  /** Fallback path for the back button; omit for top-level screens. */
  backTo?: string;
  onBack?: () => void;
  children?: ReactNode;
}) {
  return (
    <header className="header">
      {(backTo !== undefined || onBack) && (
        <button
          type="button"
          className="icon-btn"
          aria-label={t.common.back}
          onClick={() => (onBack ? onBack() : goBack(backTo ?? ''))}
          style={{ marginLeft: -10 }}
        >
          <Icon name="back" />
        </button>
      )}
      <h1>{title}</h1>
      {children}
    </header>
  );
}
