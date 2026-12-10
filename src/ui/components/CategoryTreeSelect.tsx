import { useState, type ReactNode } from 'react';
import type { CategoryMark } from '../../data/types';
import { displayedMark, toggleCategoryMark } from '../../domain/filter';
import { useAppState } from '../../state/store';
import { Icon } from './Icon';

/** Category tree with include/exclude ticks (used by the dice). */
export function CategoryTreeSelect({
  marks,
  onChange,
}: {
  marks: Record<string, CategoryMark>;
  onChange: (marks: Record<string, CategoryMark>) => void;
}) {
  const { index } = useAppState();
  const [open, setOpen] = useState<Set<string>>(() => {
    // Expand the paths of marked categories so the selection is visible.
    const s = new Set<string>();
    for (const id of Object.keys(marks)) index.pathIds(id).slice(0, -1).forEach((p) => s.add(p));
    return s;
  });

  const render = (parentId: string | null, depth: number): ReactNode =>
    index.childrenOf(parentId).map((c) => {
      const hasChildren = !index.isLeaf(c.id);
      const isOpen = open.has(c.id);
      const on = displayedMark(c.id, marks, index);
      const explicit = marks[c.id];
      return (
        <div key={c.id}>
          <div className="tree-row" style={{ paddingLeft: 8 + depth * 18 }}>
            <button
              type="button"
              className="tree-toggle"
              aria-label={isOpen ? 'zuklappen' : 'aufklappen'}
              style={{ visibility: hasChildren ? 'visible' : 'hidden' }}
              onClick={() => {
                const next = new Set(open);
                if (isOpen) next.delete(c.id);
                else next.add(c.id);
                setOpen(next);
              }}
            >
              <Icon name={isOpen ? 'chevronDown' : 'chevron'} />
            </button>
            <button type="button" className="tree-label" onClick={() => onChange(toggleCategoryMark(c.id, marks, index))}>
              <span className={'tick' + (on ? ' on' : '') + (explicit === 'exclude' ? ' excluded' : '') + (on && !explicit ? ' inherited' : '')}>
                {on ? <Icon name="check" /> : explicit === 'exclude' ? <Icon name="minus" /> : null}
              </span>
              <span className="grow">{c.name}</span>
              <span className="meta">{index.totalCount(c.id) || ''}</span>
            </button>
          </div>
          {hasChildren && isOpen && render(c.id, depth + 1)}
        </div>
      );
    });

  return <div className="tree">{render(null, 0)}</div>;
}
