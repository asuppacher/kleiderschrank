import type { ReactNode } from 'react';
import { repository } from '../../data';
import { t } from '../../i18n';
import { mutate, useAppState } from '../../state/store';
import { Header } from '../components/Header';
import { Icon } from '../components/Icon';
import { navigate } from '../router';

const BACKGROUNDS: { key: keyof typeof t.backgrounds; hex: string }[] = [
  { key: 'black', hex: '#000000' },
  { key: 'anthracite', hex: '#1c1c1e' },
  { key: 'grey', hex: '#6b6b6f' },
  { key: 'lightGrey', hex: '#d9d9de' },
  { key: 'white', hex: '#ffffff' },
  { key: 'beige', hex: '#e9dcc3' },
];

export function SettingsScreen({ dataSection }: { dataSection?: ReactNode }) {
  const { settings, categories, colors } = useAppState();
  const setBackground = (hex: string) =>
    mutate(() => repository.saveSettings({ ...settings, imageBackground: hex }));
  const isPreset = BACKGROUNDS.some((b) => b.hex.toLowerCase() === settings.imageBackground.toLowerCase());

  return (
    <div className="screen">
      <Header title={t.settings.title} />
      <div className="scroll">
        <div className="list-title" style={{ marginTop: 4 }}>{t.settings.sectionCollection}</div>
        <div className="list">
          <button type="button" className="row" onClick={() => navigate('settings/categories')}>
            <Icon name="folder" className="chev" />
            <span className="grow title">{t.settings.categories}</span>
            <span className="meta">{categories.length}</span>
            <Icon name="chevron" className="chev" />
          </button>
          <button type="button" className="row" onClick={() => navigate('settings/colors')}>
            <span className="dot" style={{ background: 'conic-gradient(#d23a2f, #f2cf3a, #3a8f4e, #2f6bd8, #7d4bb0, #d23a2f)', width: 18, height: 18 }} />
            <span className="grow title">{t.settings.colors}</span>
            <span className="meta">{colors.length}</span>
            <Icon name="chevron" className="chev" />
          </button>
        </div>

        <div className="list-title">{t.settings.sectionDisplay}</div>
        <div className="list" style={{ padding: '14px 12px 12px' }}>
          <div style={{ fontWeight: 600, marginBottom: 2, paddingLeft: 4 }}>{t.settings.imageBackground}</div>
          <div className="sub" style={{ color: 'var(--text-dim)', fontSize: 13, marginBottom: 12, paddingLeft: 4 }}>
            {t.settings.imageBackgroundHint}
          </div>
          <div className="color-grid">
            {BACKGROUNDS.map((b) => (
              <button
                key={b.key}
                type="button"
                className={'color-choice' + (settings.imageBackground.toLowerCase() === b.hex ? ' on' : '')}
                onClick={() => setBackground(b.hex)}
              >
                <span className="swatch" style={{ background: b.hex, borderRadius: 10 }} />
                <span className="name">{t.backgrounds[b.key]}</span>
              </button>
            ))}
            <label className={'color-choice' + (!isPreset ? ' on' : '')} style={{ position: 'relative' }}>
              <span className="swatch" style={{ background: isPreset ? 'conic-gradient(#888, #444, #bbb, #888)' : settings.imageBackground, borderRadius: 10 }} />
              <span className="name">{t.settings.custom}</span>
              <input
                type="color"
                value={settings.imageBackground}
                onChange={(e) => setBackground(e.target.value)}
                style={{ position: 'absolute', inset: 0, opacity: 0, width: '100%', height: '100%' }}
              />
            </label>
          </div>
        </div>

        {dataSection && (
          <>
            <div className="list-title">{t.settings.sectionData}</div>
            {dataSection}
          </>
        )}

        <p className="hint" style={{ textAlign: 'center', margin: '28px 0 36px', color: 'var(--text-faint)' }}>
          {t.appName} · {t.settings.version(__APP_VERSION__)}
        </p>
      </div>
    </div>
  );
}
