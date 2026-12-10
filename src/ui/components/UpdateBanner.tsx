import { useEffect, useState } from 'react';
import { t } from '../../i18n';

/** Shows a banner when a new version of the app has been downloaded. */
export function UpdateBanner() {
  const [update, setUpdate] = useState<null | (() => void)>(null);

  useEffect(() => {
    if (!('serviceWorker' in navigator) || import.meta.env.DEV) return;
    let cancelled = false;
    import('virtual:pwa-register').then(({ registerSW }) => {
      if (cancelled) return;
      const updateSW = registerSW({
        onNeedRefresh() {
          setUpdate(() => () => updateSW(true));
        },
      });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!update) return null;
  return (
    <div className="update-banner">
      <span>{t.update.available}</span>
      <button type="button" className="btn small primary" onClick={update}>
        {t.update.reload}
      </button>
    </div>
  );
}
