import { describe, expect, it } from 'vitest';
import { freshRepo, findByPath, indexOf, makeItem } from './helpers';
import { START_COLORS } from '../src/data/seed';
import {
  addCategory,
  childrenTargets,
  deleteCategory,
  deletePlan,
  moveCategory,
  renameCategory,
  reorderCategory,
} from '../src/domain/categoryService';
import { deleteColor } from '../src/domain/colorService';

describe('start data', () => {
  it('creates the agreed category tree and colours once', async () => {
    const repo = await freshRepo();
    const index = await indexOf(repo);
    expect(index.childrenOf(null).map((c) => c.name)).toEqual([
      'Oberteile',
      'Unterteile',
      'Schuhe',
      'Accessoires',
      'Anzüge',
    ]);
    expect(index.childrenOf(findByPath(index, 'Oberteile').id).map((c) => c.name)).toEqual([
      'Jacken',
      'Pullover',
      'Shirts',
      'Tanktops',
      'Hemden',
    ]);
    expect(index.childrenOf(findByPath(index, 'Oberteile', 'Hemden').id).map((c) => c.name)).toEqual([
      'Langarm',
      'Kurzarm',
    ]);
    expect(index.isLeaf(findByPath(index, 'Oberteile', 'Hemden', 'Langarm').id)).toBe(true);
    expect(index.childrenOf(findByPath(index, 'Accessoires', 'Sonstiges').id).map((c) => c.name)).toEqual([
      'Krawatten',
      'Fliegen',
      'Tücher',
      'Sonstiges',
    ]);
    expect(index.childrenOf(findByPath(index, 'Anzüge').id).map((c) => c.name)).toEqual(['Zweiteiler', 'Sakkos']);
    expect(index.isLeaf(findByPath(index, 'Unterteile', 'Kurze Hosen').id)).toBe(true);
    const colors = await repo.listColors();
    expect(colors.sort((a, b) => a.sortOrder - b.sortOrder).map((c) => c.name)).toEqual(START_COLORS.map((c) => c.name));

    await repo.init(); // second start must not duplicate
    expect((await repo.listCategories()).length).toBe(index.categories.length);
  });
});

describe('category rules', () => {
  it('moves items into a new sub-category when the parent held items', async () => {
    const repo = await freshRepo();
    let index = await indexOf(repo);
    const shorts = findByPath(index, 'Unterteile', 'Kurze Hosen');
    const color = (await repo.listColors())[0];
    await repo.saveItems([makeItem({ categoryId: shorts.id, primaryColorId: color.id })]);
    const sub = await addCategory(repo, 'Jeans-Shorts', shorts.id);
    const items = await repo.listItems();
    expect(items[0].categoryId).toBe(sub.id);
    index = await indexOf(repo);
    expect(index.directCount(shorts.id)).toBe(0);
  });

  it('renames and reorders', async () => {
    const repo = await freshRepo();
    let index = await indexOf(repo);
    const shoes = findByPath(index, 'Schuhe');
    await renameCategory(repo, shoes.id, '  Schuhwerk ');
    await reorderCategory(repo, shoes.id, -1);
    index = await indexOf(repo);
    expect(index.childrenOf(null).map((c) => c.name)).toEqual([
      'Oberteile',
      'Schuhwerk',
      'Unterteile',
      'Accessoires',
      'Anzüge',
    ]);
  });

  it('refuses to move a category into its own subtree', async () => {
    const repo = await freshRepo();
    const index = await indexOf(repo);
    const tops = findByPath(index, 'Oberteile');
    const jackets = findByPath(index, 'Oberteile', 'Jacken');
    await expect(moveCategory(repo, tops.id, jackets.id)).rejects.toThrow('into-own-subtree');
  });

  it('needs an item target when moving below a category with items', async () => {
    const repo = await freshRepo();
    const index = await indexOf(repo);
    const belts = findByPath(index, 'Accessoires', 'Gürtel');
    const scarves = findByPath(index, 'Accessoires', 'Schals');
    const color = (await repo.listColors())[0];
    await repo.saveItems([makeItem({ categoryId: belts.id, primaryColorId: color.id })]);
    await expect(moveCategory(repo, scarves.id, belts.id)).rejects.toThrow('items-target-required');
    await moveCategory(repo, scarves.id, belts.id, scarves.id);
    expect((await repo.listItems())[0].categoryId).toBe(scarves.id);
  });

  it('never deletes items with a category', async () => {
    const repo = await freshRepo();
    let index = await indexOf(repo);
    const jeans = findByPath(index, 'Unterteile', 'Lange Hosen', 'Jeans');
    const cargo = findByPath(index, 'Unterteile', 'Lange Hosen', 'Cargohosen');
    const color = (await repo.listColors())[0];
    await repo.saveItems([makeItem({ categoryId: jeans.id, primaryColorId: color.id })]);
    index = await indexOf(repo);
    expect(deletePlan(index, jeans.id)).toEqual({ kind: 'items', count: 1 });
    await expect(deleteCategory(repo, jeans.id)).rejects.toThrow('items-target-required');
    await deleteCategory(repo, jeans.id, { itemsTargetId: cargo.id });
    expect((await repo.listItems())[0].categoryId).toBe(cargo.id);
    index = await indexOf(repo);
    expect(index.get(jeans.id)).toBeUndefined();
  });

  it('moves sub-categories when deleting a parent', async () => {
    const repo = await freshRepo();
    let index = await indexOf(repo);
    const jewellery = findByPath(index, 'Accessoires', 'Schmuck');
    const accessories = findByPath(index, 'Accessoires');
    const targets = childrenTargets(index, jewellery.id);
    expect(targets).toContain(null);
    expect(targets.some((t) => t?.id === jewellery.id)).toBe(false);
    await deleteCategory(repo, jewellery.id, { childrenTargetParentId: accessories.id });
    index = await indexOf(repo);
    const names = index.childrenOf(accessories.id).map((c) => c.name);
    expect(names).toContain('Uhren');
    expect(names).not.toContain('Schmuck');
  });
});

describe('colour rules', () => {
  it('replaces a deleted colour on items', async () => {
    const repo = await freshRepo();
    const index = await indexOf(repo);
    const [black, white, grey] = await repo.listColors().then((c) => c.sort((a, b) => a.sortOrder - b.sortOrder));
    const leaf = findByPath(index, 'Schuhe', 'Sneaker');
    await repo.saveItems([
      makeItem({ categoryId: leaf.id, primaryColorId: black.id, secondaryColorId: white.id }),
      makeItem({ categoryId: leaf.id, primaryColorId: grey.id, secondaryColorId: black.id }),
    ]);
    await expect(deleteColor(repo, black.id, null)).rejects.toThrow('replacement-required');
    await deleteColor(repo, black.id, white.id);
    const items = await repo.listItems();
    const a = items.find((i) => i.secondaryColorId === null && i.primaryColorId === white.id);
    expect(a).toBeDefined(); // secondary equal to new primary is cleared
    const b = items.find((i) => i.primaryColorId === grey.id);
    expect(b?.secondaryColorId).toBe(white.id);
  });
});
