import { useState } from 'react';
import type { Category } from '../../data/types';
import { t } from '../../i18n';
import { useAppState } from '../../state/store';
import { Icon } from './Icon';
import { Sheet } from './Sheet';

/**
 * Navigates the category tree in a sheet and lets the user pick one category.
 * `selectable` decides which categories (or the top level, null) may be chosen.
 */
export function CategoryPicker({
  title,
  selectable,
  allowRoot = false,
  initialParentId = null,
  onPick,
  onClose,
}: {
  title: string;
  selectable: (category: Category) => boolean;
  allowRoot?: boolean;
  initialParentId?: string | null;
  onPick: (id: string | null) => void;
  onClose: () => void;
}) {
  const { index } = useAppState();
  const [parentId, setParentId] = useState<string | null>(() =>
    initialParentId && index.get(initialParentId) ? initialParentId : null,
  );
  const parent = index.get(parentId);
  const children = index.childrenOf(parentId);

  return (
    <Sheet
      title={parent ? parent.name : title}
      onClose={onClose}
      scrollKey={parentId}
      headerLeft={
        parent ? (
          <button
            type="button"
            className="icon-btn"
            aria-label={t.common.back}
            onClick={() => setParentId(parent.parentId)}
            style={{ marginLeft: -8 }}
          >
            <Icon name="back" />
          </button>
        ) : undefined
      }
    >
      {parent && <p className="hint">{index.pathLabel(parent.id)}</p>}
      <div className="list">
        {!parent && allowRoot && (
          <button type="button" className="row" onClick={() => onPick(null)}>
            <span className="grow title">{t.categories.topLevel}</span>
            <Icon name="check" className="chev" />
          </button>
        )}
        {parent && selectable(parent) && !index.isLeaf(parent.id) && (
          <button type="button" className="row" onClick={() => onPick(parent.id)}>
            <span className="grow title">{t.categories.chooseThis(parent.name)}</span>
            <Icon name="check" className="chev" />
          </button>
        )}
        {children.map((c) => {
          const leaf = index.isLeaf(c.id);
          const canPick = selectable(c);
          if (leaf) {
            return (
              <button
                key={c.id}
                type="button"
                className="row"
                disabled={!canPick}
                style={canPick ? undefined : { opacity: 0.35 }}
                onClick={() => onPick(c.id)}
              >
                <span className="grow title">{c.name}</span>
                {canPick && <span className="meta">{index.totalCount(c.id) || ''}</span>}
              </button>
            );
          }
          return (
            <button key={c.id} type="button" className="row" onClick={() => setParentId(c.id)}>
              <span className="grow title">{c.name}</span>
              <span className="meta">{index.totalCount(c.id) || ''}</span>
              <Icon name="chevron" className="chev" />
            </button>
          );
        })}
        {children.length === 0 && !allowRoot && <p className="hint">{t.categories.noChildren}</p>}
      </div>
    </Sheet>
  );
}
