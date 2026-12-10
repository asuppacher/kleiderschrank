import 'fake-indexeddb/auto';
import { DexieRepository } from '../src/data/dexieRepository';
import type { Item } from '../src/data/types';
import { newId, nowIso } from '../src/data/types';
import { CategoryIndex } from '../src/domain/categoryTree';

export async function freshRepo() {
  const repo = new DexieRepository('test-' + newId());
  await repo.init();
  return repo;
}

export async function indexOf(repo: DexieRepository) {
  return new CategoryIndex(await repo.listCategories(), await repo.listItems());
}

export function findByPath(index: CategoryIndex, ...names: string[]) {
  let parentId: string | null = null;
  let found = undefined;
  for (const name of names) {
    found = index.childrenOf(parentId).find((c) => c.name === name);
    if (!found) throw new Error('not found: ' + names.join(' › '));
    parentId = found.id;
  }
  return found!;
}

export function makeItem(partial: Partial<Item> & Pick<Item, 'categoryId' | 'primaryColorId'>): Item {
  const now = nowIso();
  return {
    id: newId(),
    name: 'Teil',
    brand: null,
    condition: 'new',
    secondaryColorId: null,
    imageId: newId(),
    createdAt: now,
    updatedAt: now,
    ...partial,
  };
}
