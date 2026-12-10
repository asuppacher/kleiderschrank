import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import type { Item, ItemFilter } from '../../data/types';
import { emptyFilter } from '../../data/types';
import { activeFilterCount, matchesFilter } from '../../domain/filter';
import { displayName, matchesSearch } from '../../domain/itemText';
import { t } from '../../i18n';
import { useAppState } from '../../state/store';
import { FilterSheet } from '../components/FilterSheet';
import { Header } from '../components/Header';
import { Icon } from '../components/Icon';
import { Thumb } from '../components/Thumb';
import { navigate } from '../router';

const COLUMNS = 3;
const GAP = 6;
const SIDE_PADDING = 12;

/** Remembered scroll positions per category. */
const savedOffsets = new Map<string, number>();

function ItemGrid({ items, scrollKey }: { items: Item[]; scrollKey: string }) {
  const parentRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useLayoutEffect(() => {
    const el = parentRef.current;
    if (!el) return;
    const update = () => {
      const w = el.clientWidth;
      if (w > 0) {
        setWidth((prev) => {
          if (prev === 0) {
            // Became visible again (tab switch): restore the scroll position.
            requestAnimationFrame(() => {
              el.scrollTop = savedOffsets.get(scrollKey) ?? 0;
            });
          }
          return w;
        });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [scrollKey]);

  const cell = width ? (width - SIDE_PADDING * 2 - GAP * (COLUMNS - 1)) / COLUMNS : 120;
  const rows = Math.ceil(items.length / COLUMNS);
  const virtualizer = useVirtualizer({
    count: rows,
    getScrollElement: () => parentRef.current,
    estimateSize: () => cell + GAP,
    overscan: 5,
    initialOffset: () => savedOffsets.get(scrollKey) ?? 0,
  });

  useEffect(() => {
    virtualizer.measure();
  }, [cell, virtualizer]);

  return (
    <div
      ref={parentRef}
      className="scroll"
      onScroll={(e) => {
        const el = e.currentTarget;
        if (el.clientWidth > 0) savedOffsets.set(scrollKey, el.scrollTop);
      }}
    >
      <div style={{ height: virtualizer.getTotalSize() + 24, position: 'relative' }}>
        {virtualizer.getVirtualItems().map((row) => (
          <div
            key={row.key}
            className="grid-row"
            style={{
              transform: `translateY(${row.start}px)`,
              height: cell,
              gap: GAP,
              padding: `0 ${SIDE_PADDING}px`,
              gridTemplateColumns: `repeat(${COLUMNS}, 1fr)`,
            }}
          >
            {items.slice(row.index * COLUMNS, row.index * COLUMNS + COLUMNS).map((item) => (
              <button
                key={item.id}
                type="button"
                className="grid-cell"
                aria-label={displayName(item)}
                onClick={() => navigate(`item/${item.id}`)}
              >
                <Thumb imageId={item.imageId} />
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function CollectionScreen({
  categoryId,
  filter,
  onFilterChange,
  query,
  onQueryChange,
}: {
  categoryId: string | null;
  filter: ItemFilter;
  onFilterChange: (filter: ItemFilter) => void;
  query: string;
  onQueryChange: (query: string) => void;
}) {
  const { items, index } = useAppState();
  const [filterOpen, setFilterOpen] = useState(false);
  const category = index.get(categoryId);
  const children = index.childrenOf(category?.id ?? null);

  const scopeItems = useMemo(() => {
    if (!category) return items;
    const ids = index.subtreeIds(category.id);
    return items.filter((i) => ids.has(i.categoryId));
  }, [items, index, category]);

  const shown = useMemo(
    () => scopeItems.filter((i) => matchesFilter(i, filter, index) && matchesSearch(i, query)),
    [scopeItems, filter, index, query],
  );
  const filterCount = activeFilterCount(filter, false);
  const narrowed = filterCount > 0 || query.trim() !== '';

  return (
    <div className="screen">
      <Header
        title={category ? category.name : t.collection.title}
        onBack={category ? () => navigate(category.parentId ? `c/${category.parentId}` : '') : undefined}
      >
        <button type="button" className="icon-btn" aria-label={t.collection.filter} onClick={() => setFilterOpen(true)}>
          <Icon name="filter" />
          {filterCount > 0 && <span className="badge">{filterCount}</span>}
        </button>
      </Header>

      {category?.parentId && <p className="hint" style={{ margin: '-6px 16px 8px' }}>{index.pathLabel(category.id)}</p>}

      <div className="search">
        <Icon name="search" />
        <input
          type="search"
          value={query}
          placeholder={t.collection.search}
          onChange={(e) => onQueryChange(e.target.value)}
          enterKeyHint="search"
          autoComplete="off"
          autoCorrect="off"
        />
        {query && (
          <button type="button" aria-label={t.collection.clearSearch} onClick={() => onQueryChange('')}>
            <Icon name="close" />
          </button>
        )}
      </div>

      {children.length > 0 && (
        <div className="chips">
          {children.map((c) => (
            <button key={c.id} type="button" className="chip" onClick={() => navigate(`c/${c.id}`)}>
              {c.name}
              <span className="count">{index.totalCount(c.id)}</span>
            </button>
          ))}
        </div>
      )}

      <div className="count-line">
        {narrowed ? t.collection.countFiltered(shown.length, scopeItems.length) : t.collection.count(scopeItems.length)}
      </div>

      {shown.length > 0 ? (
        <ItemGrid items={shown} scrollKey={category?.id ?? 'root'} />
      ) : (
        <div className="scroll">
          <p className="empty" style={{ whiteSpace: 'pre-line' }}>
            {items.length === 0 ? t.collection.emptyAll : narrowed ? t.collection.emptyFiltered : t.collection.emptyCategory}
          </p>
          {narrowed && (
            <div style={{ textAlign: 'center' }}>
              <button
                type="button"
                className="btn small"
                onClick={() => {
                  onFilterChange(emptyFilter());
                  onQueryChange('');
                }}
              >
                {t.collection.resetFilter}
              </button>
            </div>
          )}
        </div>
      )}

      {filterOpen && (
        <FilterSheet filter={filter} onChange={onFilterChange} baseItems={scopeItems} onClose={() => setFilterOpen(false)} />
      )}
    </div>
  );
}
