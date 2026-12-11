import { describe, expect, it } from 'vitest';
import { freshRepo, findByPath, indexOf, makeItem } from './helpers';
import { addCategory } from '../src/domain/categoryService';
import { runDataMigrations } from '../src/domain/migrations';
import { emptyFilter, newId, nowIso } from '../src/data/types';

/** Recreates the earlier start data: Hemden › Langarm › Formell, Casual. */
async function oldLayout() {
  const repo = await freshRepo();
  const langarm = findByPath(await indexOf(repo), 'Oberteile', 'Hemden', 'Langarm');
  const formell = await addCategory(repo, 'Formell', langarm.id);
  const casual = await addCategory(repo, 'Casual', langarm.id);
  return { repo, langarm, formell, casual };
}

describe('data migrations', () => {
  it('merges Formell and Casual into Langarm, keeping items and dice marks', async () => {
    const { repo, langarm, formell, casual } = await oldLayout();
    const color = (await repo.listColors())[0];
    const a = makeItem({ categoryId: formell.id, primaryColorId: color.id });
    const b = makeItem({ categoryId: casual.id, primaryColorId: color.id });
    await repo.saveItems([a, b]);
    const filter = { ...emptyFilter(), categoryMarks: { [formell.id]: 'include' as const } };
    await repo.saveDiceTemplate({
      id: newId(),
      name: 'Büro',
      slots: [{ id: newId(), count: 1, filter }],
      createdAt: nowIso(),
      updatedAt: nowIso(),
    });

    await runDataMigrations(repo);

    const index = await indexOf(repo);
    expect(index.isLeaf(langarm.id)).toBe(true);
    expect(index.get(formell.id)).toBeUndefined();
    expect(index.get(casual.id)).toBeUndefined();
    expect((await repo.listItems()).map((i) => i.categoryId)).toEqual([langarm.id, langarm.id]);
    const [template] = await repo.listDiceTemplates();
    expect(template.slots[0].filter.categoryMarks).toEqual({ [langarm.id]: 'include' });
  });

  it('runs only once and leaves categories the user creates later alone', async () => {
    const { repo, langarm } = await oldLayout();
    await runDataMigrations(repo);
    await addCategory(repo, 'Formell', langarm.id);
    await addCategory(repo, 'Casual', langarm.id);
    await runDataMigrations(repo);
    const index = await indexOf(repo);
    expect(index.childrenOf(langarm.id).map((c) => c.name)).toEqual(['Formell', 'Casual']);
  });

  it('does nothing if the user already changed that part of the tree', async () => {
    const { repo, langarm, formell } = await oldLayout();
    await addCategory(repo, 'Business', langarm.id);
    await runDataMigrations(repo);
    const index = await indexOf(repo);
    expect(index.childrenOf(langarm.id).map((c) => c.name)).toEqual(['Formell', 'Casual', 'Business']);
    expect(index.get(formell.id)).toBeDefined();
  });

  it('is a no-op on a fresh install', async () => {
    const repo = await freshRepo();
    const before = (await repo.listCategories()).length;
    await runDataMigrations(repo);
    expect((await repo.listCategories()).length).toBe(before);
  });
});
