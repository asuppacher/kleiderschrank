import type { CategoryMark, Item, ItemFilter } from '../data/types';
import type { CategoryIndex } from './categoryTree';
import { brandKey } from './itemText';

/**
 * Category rule: the nearest explicitly marked category on the path decides.
 * Without any "include" mark, all categories are allowed.
 */
export function categoryAllowed(categoryId: string, marks: Record<string, CategoryMark>, index: CategoryIndex): boolean {
  const hasInclude = Object.values(marks).includes('include');
  if (!hasInclude) return true;
  const path = index.pathIds(categoryId);
  for (let i = path.length - 1; i >= 0; i--) {
    const mark = marks[path[i]];
    if (mark) return mark === 'include';
  }
  return false;
}

/** Within a group "or", between groups "and". */
export function matchesFilter(item: Item, filter: ItemFilter, index: CategoryIndex): boolean {
  if (filter.conditions.length > 0 && !filter.conditions.includes(item.condition)) return false;
  if (filter.colorIds.length > 0) {
    const colorHit =
      filter.colorIds.includes(item.primaryColorId) ||
      (item.secondaryColorId !== null && filter.colorIds.includes(item.secondaryColorId));
    if (!colorHit) return false;
  }
  if (filter.brandKeys.length > 0 && !filter.brandKeys.includes(brandKey(item.brand))) return false;
  if (!categoryAllowed(item.categoryId, filter.categoryMarks, index)) return false;
  return true;
}

export function activeFilterCount(filter: ItemFilter, includeCategories = true): number {
  return (
    filter.colorIds.length +
    filter.brandKeys.length +
    filter.conditions.length +
    (includeCategories ? Object.keys(filter.categoryMarks).length : 0)
  );
}

/** Effective state of a category in the selection tree (for display). */
export function displayedMark(categoryId: string, marks: Record<string, CategoryMark>, index: CategoryIndex): boolean {
  const path = index.pathIds(categoryId);
  for (let i = path.length - 1; i >= 0; i--) {
    const mark = marks[path[i]];
    if (mark) return mark === 'include';
  }
  return false;
}

/**
 * Toggles a category in the selection tree. Marks below the toggled category are cleared,
 * so selecting a parent always selects its whole subtree.
 */
export function toggleCategoryMark(
  categoryId: string,
  marks: Record<string, CategoryMark>,
  index: CategoryIndex,
): Record<string, CategoryMark> {
  const next: Record<string, CategoryMark> = { ...marks };
  const current = displayedMark(categoryId, marks, index);
  const parentId = index.get(categoryId)?.parentId ?? null;
  const inherited = parentId ? displayedMark(parentId, marks, index) : false;
  for (const id of index.subtreeIds(categoryId)) delete next[id];
  const wanted = !current;
  if (wanted !== inherited) next[categoryId] = wanted ? 'include' : 'exclude';
  // Drop dangling excludes that no longer sit below an include.
  for (const [id, mark] of Object.entries(next)) {
    if (mark === 'exclude') {
      const pid = index.get(id)?.parentId ?? null;
      if (!pid || !displayedMark(pid, next, index)) delete next[id];
    }
  }
  return next;
}
