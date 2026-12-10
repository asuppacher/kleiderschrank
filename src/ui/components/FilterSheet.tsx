import { useMemo } from 'react';
import type { Condition, Item, ItemFilter } from '../../data/types';
import { emptyFilter } from '../../data/types';
import { matchesFilter } from '../../domain/filter';
import { listBrands } from '../../domain/itemText';
import { t } from '../../i18n';
import { useAppState } from '../../state/store';
import { CategoryTreeSelect } from './CategoryTreeSelect';
import { ColorGrid } from './ColorPicker';
import { Sheet } from './Sheet';

function toggle<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

/** Filter for colour, brand, Neukauf/Vintage – and, for the dice, categories. */
export function FilterSheet({
  title = t.filter.title,
  filter,
  onChange,
  baseItems,
  showCategories = false,
  onClose,
}: {
  title?: string;
  filter: ItemFilter;
  onChange: (filter: ItemFilter) => void;
  /** Items the filter is applied to (for the live result count and brand list). */
  baseItems: Item[];
  showCategories?: boolean;
  onClose: () => void;
}) {
  const { colors, index } = useAppState();
  const brands = useMemo(() => listBrands(baseItems), [baseItems]);
  const resultCount = useMemo(() => baseItems.filter((i) => matchesFilter(i, filter, index)).length, [baseItems, filter, index]);
  const conditions: { value: Condition; label: string }[] = [
    { value: 'new', label: t.item.conditionNew },
    { value: 'vintage', label: t.item.conditionVintage },
  ];

  return (
    <Sheet
      title={title}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn" onClick={() => onChange(emptyFilter())}>
            {t.filter.reset}
          </button>
          <button type="button" className="btn primary" style={{ flex: 2 }} onClick={onClose}>
            {t.filter.apply(resultCount)}
          </button>
        </>
      }
    >
      {showCategories && (
        <>
          <div className="list-title" style={{ marginTop: 0 }}>{t.filter.categories}</div>
          <p className="hint" style={{ marginTop: 0 }}>{t.filter.categoriesHint}</p>
          <CategoryTreeSelect marks={filter.categoryMarks} onChange={(categoryMarks) => onChange({ ...filter, categoryMarks })} />
        </>
      )}

      <div className="list-title" style={showCategories ? undefined : { marginTop: 0 }}>{t.filter.condition}</div>
      <div className="pad wrap-chips">
        {conditions.map((c) => (
          <button
            key={c.value}
            type="button"
            className={'chip' + (filter.conditions.includes(c.value) ? ' on' : '')}
            onClick={() => onChange({ ...filter, conditions: toggle(filter.conditions, c.value) })}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="list-title">{t.filter.colors}</div>
      <p className="hint" style={{ marginTop: 0 }}>{t.filter.colorsHint}</p>
      <div className="pad">
        <ColorGrid
          colors={colors}
          value={filter.colorIds}
          multi
          onChange={(id) => id && onChange({ ...filter, colorIds: toggle(filter.colorIds, id) })}
        />
      </div>

      <div className="list-title">{t.filter.brands}</div>
      <div className="pad wrap-chips" style={{ paddingBottom: 12 }}>
        {brands.length === 0 && <span className="hint" style={{ margin: 0 }}>{t.filter.noBrands}</span>}
        {brands.map((b) => (
          <button
            key={b.key}
            type="button"
            className={'chip' + (filter.brandKeys.includes(b.key) ? ' on' : '')}
            onClick={() => onChange({ ...filter, brandKeys: toggle(filter.brandKeys, b.key) })}
          >
            {b.key === '' ? t.filter.noBrandLabel : b.label}
            <span className="count">{b.count}</span>
          </button>
        ))}
      </div>
    </Sheet>
  );
}
