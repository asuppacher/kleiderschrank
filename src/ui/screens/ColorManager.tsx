import { useState } from 'react';
import { repository } from '../../data';
import type { Color } from '../../data/types';
import { addColor, colorUsage, deleteColor, reorderColor, updateColor } from '../../domain/colorService';
import { t } from '../../i18n';
import { mutate, useAppState } from '../../state/store';
import { ColorDot, ColorGrid } from '../components/ColorPicker';
import { alertDialog, confirmDialog, toast } from '../components/Dialogs';
import { Header } from '../components/Header';
import { Icon } from '../components/Icon';
import { Sheet } from '../components/Sheet';

async function guarded(work: () => Promise<void>) {
  try {
    await mutate(work);
    return true;
  } catch (err) {
    console.error(err);
    await alertDialog({ title: t.errors.generic, message: err instanceof Error ? err.message : String(err) });
    return false;
  }
}

function ColorEditor({ color, onClose }: { color: Color | null; onClose: () => void }) {
  const { colors, items } = useAppState();
  const [name, setName] = useState(color?.name ?? '');
  const [hex, setHex] = useState(color?.hex ?? '#808080');
  const [replacing, setReplacing] = useState(false);
  const usage = color ? colorUsage(items, color.id) : { primary: 0, secondary: 0 };
  const used = usage.primary + usage.secondary;

  const save = async () => {
    const ok = await guarded(async () => {
      if (color) await updateColor(repository, color.id, name, hex);
      else await addColor(repository, name, hex);
    });
    if (ok) onClose();
  };

  const remove = async () => {
    if (!color) return;
    if (colors.length <= 1) {
      await alertDialog({ title: t.colors.deleteTitle(color.name), message: t.colors.lastColor });
      return;
    }
    if (used === 0) {
      const ok = await confirmDialog({ title: t.colors.deleteTitle(color.name), message: t.colors.deleteUnused, confirmLabel: t.common.delete, danger: true });
      if (!ok) return;
      if (await guarded(() => deleteColor(repository, color.id, null))) {
        toast(t.colors.deleted);
        onClose();
      }
      return;
    }
    setReplacing(true);
  };

  if (replacing && color) {
    const others = colors.filter((c) => c.id !== color.id);
    return (
      <Sheet title={t.colors.replacementTitle} onClose={() => setReplacing(false)}>
        <p className="hint" style={{ marginTop: 0 }}>
          {t.colors.deleteReplaceInfo(used)} {usage.primary === 0 ? t.colors.deleteReplaceOrNone : ''}
        </p>
        <div className="pad" style={{ paddingBottom: 12 }}>
          <ColorGrid
            colors={others}
            value={'__none__'}
            allowNone={usage.primary === 0}
            onChange={async (replacementId) => {
              const label = replacementId ? others.find((c) => c.id === replacementId)?.name : t.common.none;
              const ok = await confirmDialog({
                title: t.colors.deleteTitle(color.name),
                message: `${t.colors.usage(used)} → ${label}`,
                confirmLabel: t.common.delete,
                danger: true,
              });
              if (!ok) return;
              if (await guarded(() => deleteColor(repository, color.id, replacementId))) {
                toast(t.colors.deleted);
                onClose();
              }
            }}
          />
        </div>
      </Sheet>
    );
  }

  return (
    <Sheet
      title={color ? t.colors.editTitle : t.colors.newTitle}
      onClose={onClose}
      footer={
        <>
          {color && (
            <button type="button" className="btn danger" onClick={remove}>
              {t.common.delete}
            </button>
          )}
          <button type="button" className="btn primary" disabled={!name.trim()} onClick={save}>
            {t.common.save}
          </button>
        </>
      }
    >
      <div className="field">
        <label htmlFor="color-name">{t.colors.name}</label>
        <input id="color-name" className="input" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="color-hex">{t.colors.tone}</label>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span className="dot" style={{ width: 48, height: 48, background: hex }} />
          <input id="color-hex" type="color" value={hex} onChange={(e) => setHex(e.target.value)} style={{ width: 64, height: 44, border: 0, background: 'transparent', padding: 0 }} />
          <span className="hint" style={{ margin: 0 }}>{hex.toUpperCase()}</span>
        </div>
      </div>
      {color && <p className="hint">{t.colors.usage(used)}</p>}
    </Sheet>
  );
}

export function ColorManager() {
  const { colors, items } = useAppState();
  const [sorting, setSorting] = useState(false);
  const [editing, setEditing] = useState<Color | null | 'new'>(null);

  return (
    <div className="screen">
      <Header title={t.colors.title} backTo="settings">
        <button type="button" className="btn small ghost" onClick={() => setSorting((s) => !s)}>
          {sorting ? t.common.done : t.categories.sort}
        </button>
      </Header>
      <div className="scroll">
        <div className="list">
          {colors.map((c, i) => {
            const u = colorUsage(items, c.id);
            return sorting ? (
              <div key={c.id} className="row">
                <ColorDot color={c} size={22} />
                <span className="grow title">{c.name}</span>
                <button type="button" className="icon-btn" aria-label="nach oben" disabled={i === 0} style={{ opacity: i === 0 ? 0.25 : 1 }} onClick={() => guarded(() => reorderColor(repository, c.id, -1))}>
                  <Icon name="up" />
                </button>
                <button type="button" className="icon-btn" aria-label="nach unten" disabled={i === colors.length - 1} style={{ opacity: i === colors.length - 1 ? 0.25 : 1 }} onClick={() => guarded(() => reorderColor(repository, c.id, 1))}>
                  <Icon name="down" />
                </button>
              </div>
            ) : (
              <button key={c.id} type="button" className="row" onClick={() => setEditing(c)}>
                <ColorDot color={c} size={22} />
                <span className="grow title">{c.name}</span>
                <span className="meta">{t.colors.usage(u.primary + u.secondary)}</span>
                <Icon name="chevron" className="chev" />
              </button>
            );
          })}
        </div>
        <div className="pad" style={{ margin: '16px 0 32px' }}>
          <button type="button" className="btn block" onClick={() => setEditing('new')}>
            <Icon name="plus" /> {t.colors.add}
          </button>
        </div>
      </div>
      {editing && <ColorEditor color={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
