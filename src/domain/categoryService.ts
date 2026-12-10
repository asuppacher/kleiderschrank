import type { Repository } from '../data/repository';
import type { Category, Item } from '../data/types';
import { newId, nowIso } from '../data/types';
import { CategoryIndex } from './categoryTree';

/**
 * Rules for the category tree:
 * - Items only live in categories without sub-categories (leaves).
 * - Items are never deleted silently: whenever a change would leave items in a non-leaf,
 *   they are moved to a leaf the user has chosen.
 */
export class CategoryError extends Error {}

async function load(repo: Repository) {
  const [categories, items] = await Promise.all([repo.listCategories(), repo.listItems()]);
  return { categories, items, index: new CategoryIndex(categories, items) };
}

function moveItems(items: Item[], fromCategoryId: string, toCategoryId: string): Item[] {
  const now = nowIso();
  return items
    .filter((i) => i.categoryId === fromCategoryId)
    .map((i) => ({ ...i, categoryId: toCategoryId, updatedAt: now }));
}

function nextSortOrder(index: CategoryIndex, parentId: string | null): number {
  const siblings = index.childrenOf(parentId);
  return siblings.length ? Math.max(...siblings.map((s) => s.sortOrder)) + 1 : 0;
}

function cleanName(name: string): string {
  const trimmed = name.trim().replace(/\s+/g, ' ');
  if (!trimmed) throw new CategoryError('empty-name');
  return trimmed;
}

/**
 * Creates a category. If the parent currently holds items, they move into the new category
 * (the UI asks for confirmation before calling this).
 */
export async function addCategory(repo: Repository, name: string, parentId: string | null): Promise<Category> {
  return repo.transaction(async () => {
    const { items, index } = await load(repo);
    if (parentId && !index.get(parentId)) throw new CategoryError('parent-missing');
    const category: Category = {
      id: newId(),
      name: cleanName(name),
      parentId,
      sortOrder: nextSortOrder(index, parentId),
    };
    await repo.saveCategories([category]);
    if (parentId && index.directCount(parentId) > 0) {
      await repo.saveItems(moveItems(items, parentId, category.id));
    }
    return category;
  });
}

export async function renameCategory(repo: Repository, id: string, name: string): Promise<void> {
  await repo.transaction(async () => {
    const { index } = await load(repo);
    const category = index.get(id);
    if (!category) throw new CategoryError('missing');
    await repo.saveCategories([{ ...category, name: cleanName(name) }]);
  });
}

/** Valid new parents when moving a category (top level = null). */
export function moveTargets(index: CategoryIndex, id: string): (Category | null)[] {
  const category = index.get(id);
  const out: (Category | null)[] = [];
  if (category?.parentId !== null) out.push(null);
  for (const c of index.categories) {
    if (c.id === category?.parentId) continue;
    if (index.isInSubtree(c.id, id)) continue;
    out.push(c);
  }
  return out;
}

/**
 * Moves a category below a new parent. If the new parent holds items, they move to
 * `itemsTargetId`, which must be a leaf inside the moved subtree.
 */
export async function moveCategory(
  repo: Repository,
  id: string,
  newParentId: string | null,
  itemsTargetId?: string,
): Promise<void> {
  await repo.transaction(async () => {
    const { items, index } = await load(repo);
    const category = index.get(id);
    if (!category) throw new CategoryError('missing');
    if (newParentId === category.parentId) return;
    if (newParentId && index.isInSubtree(newParentId, id)) throw new CategoryError('into-own-subtree');
    if (newParentId && !index.get(newParentId)) throw new CategoryError('parent-missing');

    if (newParentId && index.directCount(newParentId) > 0) {
      const leavesOfMoved = index.leavesBelow(id).map((c) => c.id);
      if (!itemsTargetId || !leavesOfMoved.includes(itemsTargetId)) throw new CategoryError('items-target-required');
      await repo.saveItems(moveItems(items, newParentId, itemsTargetId));
    }
    await repo.saveCategories([{ ...category, parentId: newParentId, sortOrder: nextSortOrder(index, newParentId) }]);
  });
}

/** Moves a category one position up (-1) or down (+1) among its siblings. */
export async function reorderCategory(repo: Repository, id: string, direction: -1 | 1): Promise<void> {
  await repo.transaction(async () => {
    const { index } = await load(repo);
    const category = index.get(id);
    if (!category) return;
    const siblings = [...index.childrenOf(category.parentId)];
    const pos = siblings.findIndex((s) => s.id === id);
    const target = pos + direction;
    if (target < 0 || target >= siblings.length) return;
    [siblings[pos], siblings[target]] = [siblings[target], siblings[pos]];
    await repo.saveCategories(siblings.map((s, i) => ({ ...s, sortOrder: i })));
  });
}

export type DeletePlan =
  | { kind: 'empty' }
  | { kind: 'items'; count: number }
  | { kind: 'children'; childCount: number; itemCount: number };

export function deletePlan(index: CategoryIndex, id: string): DeletePlan {
  const children = index.childrenOf(id);
  if (children.length > 0) return { kind: 'children', childCount: children.length, itemCount: index.totalCount(id) };
  const count = index.directCount(id);
  return count > 0 ? { kind: 'items', count } : { kind: 'empty' };
}

/** Leaves that can receive the items of a deleted leaf. */
export function itemTargets(index: CategoryIndex, excludeId: string): Category[] {
  return index.leavesBelow(null).filter((c) => c.id !== excludeId);
}

/** Parents that can receive the sub-categories of a deleted category (null = top level). */
export function childrenTargets(index: CategoryIndex, id: string): (Category | null)[] {
  const out: (Category | null)[] = [null];
  for (const c of index.categories) {
    if (index.isInSubtree(c.id, id)) continue;
    if (index.directCount(c.id) > 0) continue; // would mix items and sub-categories
    out.push(c);
  }
  return out;
}

export async function deleteCategory(
  repo: Repository,
  id: string,
  opts: { itemsTargetId?: string; childrenTargetParentId?: string | null } = {},
): Promise<void> {
  await repo.transaction(async () => {
    const { items, index } = await load(repo);
    const category = index.get(id);
    if (!category) return;
    const plan = deletePlan(index, id);

    if (plan.kind === 'items') {
      const target = opts.itemsTargetId;
      if (!target || target === id || !index.get(target) || !index.isLeaf(target)) {
        throw new CategoryError('items-target-required');
      }
      await repo.saveItems(moveItems(items, id, target));
    }

    if (plan.kind === 'children') {
      if (opts.childrenTargetParentId === undefined) throw new CategoryError('children-target-required');
      const target = opts.childrenTargetParentId;
      if (target !== null) {
        if (!index.get(target) || index.isInSubtree(target, id)) throw new CategoryError('invalid-target');
        if (index.directCount(target) > 0) throw new CategoryError('invalid-target');
      }
      let order = nextSortOrder(index, target);
      const moved = index.childrenOf(id).map((child) => ({ ...child, parentId: target, sortOrder: order++ }));
      await repo.saveCategories(moved);
    }

    await repo.deleteCategory(id);
  });
}
