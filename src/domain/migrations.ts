import type { Repository } from '../data/repository';
import type { CategoryMark, DiceTemplate } from '../data/types';
import { nowIso } from '../data/types';
import { CategoryIndex } from './categoryTree';

/**
 * One-time updates of stored data, for changes to the start categories that were
 * agreed after the app had already been set up on a device. Each runs at most once
 * per device (marker in meta, kept by clearAll): a later import restores a backup
 * exactly as it was. A migration only acts if it finds the old state unchanged.
 */
interface DataMigration {
  id: string;
  run(repo: Repository): Promise<void>;
}

const MIGRATIONS: DataMigration[] = [{ id: '2026-12-hemden-langarm-ohne-unterteilung', run: mergeLongSleeveShirts }];

export async function runDataMigrations(repo: Repository): Promise<void> {
  for (const migration of MIGRATIONS) {
    const key = 'migration:' + migration.id;
    if (await repo.getMeta(key)) continue;
    await repo.transaction(async () => {
      await migration.run(repo);
      await repo.setMeta(key, nowIso());
    });
  }
}

const norm = (name: string) => name.trim().toLocaleLowerCase('de');

/**
 * Oberteile › Hemden › Langarm › Formell/Casual becomes just Oberteile › Hemden › Langarm.
 * Items of both are moved into Langarm; dice template marks on them carry over to Langarm.
 */
async function mergeLongSleeveShirts(repo: Repository): Promise<void> {
  const items = await repo.listItems();
  const index = new CategoryIndex(await repo.listCategories(), items);
  const child = (parentId: string | null, name: string) =>
    index.childrenOf(parentId).find((c) => norm(c.name) === norm(name));

  const tops = child(null, 'Oberteile');
  const shirts = tops && child(tops.id, 'Hemden');
  const longSleeve = shirts && child(shirts.id, 'Langarm');
  if (!longSleeve) return;
  const parts = index.childrenOf(longSleeve.id);
  if (parts.map((c) => norm(c.name)).sort().join('|') !== 'casual|formell') return;
  if (!parts.every((c) => index.isLeaf(c.id))) return;

  const removed = new Set(parts.map((c) => c.id));
  const now = nowIso();
  const moved = items
    .filter((i) => removed.has(i.categoryId))
    .map((i) => ({ ...i, categoryId: longSleeve.id, updatedAt: now }));
  if (moved.length) await repo.saveItems(moved);

  for (const template of await repo.listDiceTemplates()) {
    let changed = false;
    const slots = template.slots.map((slot) => {
      const marks = { ...slot.filter.categoryMarks };
      const old: CategoryMark[] = [];
      for (const id of removed) {
        if (marks[id]) {
          old.push(marks[id]);
          delete marks[id];
        }
      }
      if (old.length === 0) return slot;
      changed = true;
      if (!marks[longSleeve.id]) {
        if (old.includes('include')) marks[longSleeve.id] = 'include';
        else if (old.length === removed.size) marks[longSleeve.id] = 'exclude';
      }
      return { ...slot, filter: { ...slot.filter, categoryMarks: marks } };
    });
    if (changed) await repo.saveDiceTemplate({ ...template, slots, updatedAt: now } satisfies DiceTemplate);
  }

  for (const id of removed) await repo.deleteCategory(id);
}
