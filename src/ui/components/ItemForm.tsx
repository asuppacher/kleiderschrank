import { useMemo, useState } from 'react';
import type { DraftProblem, ItemDraft } from '../../domain/itemService';
import { suggestBrands } from '../../domain/itemText';
import { t } from '../../i18n';
import { useAppState } from '../../state/store';
import { CategoryPicker } from './CategoryPicker';
import { ColorGrid } from './ColorPicker';
import { Icon } from './Icon';

/** All fields of an item: name, brand, Neukauf/Vintage, colours, category. */
export function ItemForm({
  draft,
  onChange,
  problems,
  showProblems,
}: {
  draft: ItemDraft;
  onChange: (draft: ItemDraft) => void;
  problems: DraftProblem[];
  showProblems: boolean;
}) {
  const { colors, items, index } = useAppState();
  const [picking, setPicking] = useState(false);
  const [brandFocused, setBrandFocused] = useState(false);
  const suggestions = useMemo(() => (brandFocused ? suggestBrands(items, draft.brand) : []), [items, draft.brand, brandFocused]);
  const set = (patch: Partial<ItemDraft>) => onChange({ ...draft, ...patch });
  const problem = (p: DraftProblem) => showProblems && problems.includes(p);
  const category = index.get(draft.categoryId);

  return (
    <>
      <div className="field">
        <label htmlFor="item-name">
          {t.item.name}
          <span className="req">*</span>
        </label>
        <input
          id="item-name"
          className="input"
          value={draft.name}
          placeholder={t.item.namePlaceholder}
          onChange={(e) => set({ name: e.target.value })}
          autoComplete="off"
          autoCapitalize="sentences"
          enterKeyHint="next"
          style={problem('name') ? { borderColor: 'var(--danger)' } : undefined}
        />
        {problem('name') && <div className="field-error">{t.item.missing.name}</div>}
      </div>

      <div className="field">
        <label htmlFor="item-brand">{t.item.brand}</label>
        <input
          id="item-brand"
          className="input"
          value={draft.brand}
          placeholder={t.item.brandPlaceholder}
          onChange={(e) => set({ brand: e.target.value })}
          onFocus={() => setBrandFocused(true)}
          onBlur={() => setTimeout(() => setBrandFocused(false), 150)}
          autoComplete="off"
          autoCorrect="off"
          enterKeyHint="done"
        />
        {suggestions.length > 0 && (
          <div className="wrap-chips" style={{ marginTop: 8 }}>
            {suggestions.map((s) => (
              <button key={s} type="button" className="chip" onMouseDown={(e) => e.preventDefault()} onClick={() => set({ brand: s })}>
                {s}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="field">
        <div className="label">
          {t.item.condition}
          <span className="req">*</span>
        </div>
        <div className="segmented">
          <button type="button" className={draft.condition === 'new' ? 'on' : ''} onClick={() => set({ condition: 'new' })}>
            {t.item.conditionNew}
          </button>
          <button type="button" className={draft.condition === 'vintage' ? 'on' : ''} onClick={() => set({ condition: 'vintage' })}>
            {t.item.conditionVintage}
          </button>
        </div>
      </div>

      <div className="field">
        <div className="label">
          {t.item.primaryColor}
          <span className="req">*</span>
        </div>
        <ColorGrid
          colors={colors}
          value={draft.primaryColorId}
          onChange={(id) => set({ primaryColorId: id, secondaryColorId: draft.secondaryColorId === id ? null : draft.secondaryColorId })}
        />
        {problem('primaryColor') && <div className="field-error">{t.item.missing.primaryColor}</div>}
      </div>

      <div className="field">
        <div className="label">
          {t.item.secondaryColor} <span style={{ fontWeight: 400, color: 'var(--text-faint)' }}>({t.item.optional})</span>
        </div>
        <ColorGrid
          colors={colors.filter((c) => c.id !== draft.primaryColorId)}
          value={draft.secondaryColorId}
          allowNone
          onChange={(id) => set({ secondaryColorId: id })}
        />
      </div>

      <div className="field">
        <div className="label">
          {t.item.category}
          <span className="req">*</span>
        </div>
        <button
          type="button"
          className="input category-button"
          onClick={() => setPicking(true)}
          style={problem('category') ? { borderColor: 'var(--danger)' } : undefined}
        >
          <span className={category ? '' : 'placeholder'}>{category ? index.pathLabel(category.id) : t.item.chooseCategory}</span>
          <Icon name="chevron" className="chev" />
        </button>
        {problem('category') && <div className="field-error">{t.item.missing.category}</div>}
      </div>

      {picking && (
        <CategoryPicker
          title={t.item.pickCategoryTitle}
          selectable={(c) => index.isLeaf(c.id)}
          initialParentId={category?.parentId ?? null}
          onPick={(id) => {
            setPicking(false);
            if (id) set({ categoryId: id });
          }}
          onClose={() => setPicking(false)}
        />
      )}
    </>
  );
}
