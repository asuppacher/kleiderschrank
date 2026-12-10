import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { t } from '../../i18n';
import { dismissKeyboard } from '../viewport';
import { Icon } from './Icon';

/**
 * Bottom sheet used for pickers and forms. It is as tall as its content needs,
 * at most up to just below the top edge of the visible screen; only then does
 * its body scroll. It is rendered straight into <body>, so no surrounding
 * screen can clip it; it hides together with the tab it was opened from.
 */
export function Sheet({
  title,
  onClose,
  children,
  footer,
  headerLeft,
  scrollKey,
}: {
  title: ReactNode;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  headerLeft?: ReactNode;
  /** When this changes (e.g. another category level), the body scrolls back to the top. */
  scrollKey?: string | number | null;
}) {
  const anchorRef = useRef<HTMLSpanElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const [tabHidden, setTabHidden] = useState(false);

  useLayoutEffect(() => {
    const tab = anchorRef.current?.closest<HTMLElement>('.tab-area');
    if (!tab) return;
    const sync = () => setTabHidden(tab.hidden !== false);
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(tab, { attributes: true, attributeFilter: ['hidden'] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // A text field outside the sheet may still hold the keyboard open (iOS keeps
  // it open when a button is tapped); it would cover the lower part of the sheet.
  useLayoutEffect(() => {
    dismissKeyboard(sheetRef.current);
  }, []);

  useLayoutEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
  }, [scrollKey]);

  const sheet = createPortal(
    <div className="overlay" hidden={tabHidden} onClick={onClose}>
      <div ref={sheetRef} className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="sheet-head">
          {headerLeft}
          <h2>{title}</h2>
          <button type="button" className="icon-btn" aria-label={t.common.close} onClick={onClose}>
            <Icon name="close" />
          </button>
        </div>
        <div ref={bodyRef} className="sheet-body">
          {children}
        </div>
        {footer && <div className="sheet-foot">{footer}</div>}
      </div>
    </div>,
    document.body,
  );

  return (
    <>
      <span ref={anchorRef} hidden />
      {sheet}
    </>
  );
}
