import type { Color } from '../../data/types';
import { t } from '../../i18n';
import { Icon } from './Icon';

/** Grid of colour dots; with `allowNone`, a "Keine" option is offered first. */
export function ColorGrid({
  colors,
  value,
  onChange,
  allowNone = false,
  multi,
}: {
  colors: Color[];
  value: string | null | string[];
  onChange: (id: string | null) => void;
  allowNone?: boolean;
  multi?: boolean;
}) {
  const isOn = (id: string | null) => (multi && Array.isArray(value) ? id !== null && value.includes(id) : value === id);
  return (
    <div className="color-grid">
      {allowNone && (
        <button type="button" className={'color-choice none' + (isOn(null) ? ' on' : '')} onClick={() => onChange(null)}>
          <span className="swatch">
            <Icon name="minus" />
          </span>
          <span className="name">{t.common.none}</span>
        </button>
      )}
      {colors.map((c) => (
        <button
          key={c.id}
          type="button"
          className={'color-choice' + (isOn(c.id) ? ' on' : '')}
          onClick={() => onChange(c.id)}
          aria-pressed={isOn(c.id)}
        >
          <span className="swatch" style={{ background: c.hex }} />
          <span className="name">{c.name}</span>
        </button>
      ))}
    </div>
  );
}

export function ColorDot({ color, size = 14 }: { color: Color | undefined; size?: number }) {
  return <span className="dot" style={{ background: color?.hex ?? 'transparent', width: size, height: size }} />;
}
