import { describe, expect, it } from 'vitest';
import { freshRepo, findByPath, indexOf, makeItem } from './helpers';
import { newSlot, roll, rerollOne } from '../src/domain/dice';
import { toggleCategoryMark } from '../src/domain/filter';
import { emptyFilter } from '../src/data/types';

function seq(...values: number[]) {
  let i = 0;
  return () => values[i++ % values.length];
}

describe('dice', () => {
  it('never returns the same item twice and respects slot filters', async () => {
    const repo = await freshRepo();
    let index = await indexOf(repo);
    const color = (await repo.listColors())[0];
    const tee = findByPath(index, 'Oberteile', 'Shirts', 'T-Shirts (Regular)');
    const jeans = findByPath(index, 'Unterteile', 'Lange Hosen', 'Jeans');
    const items = [
      makeItem({ categoryId: tee.id, primaryColorId: color.id, name: 'T1' }),
      makeItem({ categoryId: tee.id, primaryColorId: color.id, name: 'T2' }),
      makeItem({ categoryId: jeans.id, primaryColorId: color.id, name: 'J1' }),
    ];
    await repo.saveItems(items);
    index = await indexOf(repo);
    const tops = newSlot({ ...emptyFilter(), categoryMarks: toggleCategoryMark(findByPath(index, 'Oberteile').id, {}, index) });
    const bottoms = newSlot({ ...emptyFilter(), categoryMarks: toggleCategoryMark(findByPath(index, 'Unterteile').id, {}, index) });
    tops.count = 2;
    for (let n = 0; n < 20; n++) {
      const { results, problems } = roll([tops, bottoms], items, index, null);
      expect(problems).toEqual([]);
      const ids = results.map((r) => r.itemId);
      expect(new Set(ids).size).toBe(3);
      expect(results[2].itemId).toBe(items[2].id);
    }
  });

  it('keeps held results and reports too small selections', async () => {
    const repo = await freshRepo();
    const index = await indexOf(repo);
    const color = (await repo.listColors())[0];
    const leaf = findByPath(index, 'Schuhe', 'Sneaker');
    const items = [1, 2, 3].map((n) => makeItem({ categoryId: leaf.id, primaryColorId: color.id, name: 'S' + n }));
    const slot = { ...newSlot(), count: 2 };
    const first = roll([slot], items, index, null, seq(0, 0));
    expect(first.results.map((r) => r.itemId)).toEqual([items[0].id, items[1].id]);
    const held = first.results.map((r, i) => ({ ...r, held: i === 0 }));
    for (let n = 0; n < 10; n++) {
      const again = roll([slot], items, index, held);
      expect(again.results[0].itemId).toBe(items[0].id);
      expect(again.results[1].itemId).not.toBe(items[0].id);
    }
    const tooMany = roll([{ ...slot, count: 5 }], items, index, null);
    expect(tooMany.problems).toEqual([{ slotId: slot.id, kind: 'tooFew', available: 3, wanted: 5 }]);
    const none = roll([slot], [], index, null);
    expect(none.problems[0].kind).toBe('empty');
  });

  it('rerolls one result to a different item when possible', async () => {
    const repo = await freshRepo();
    const index = await indexOf(repo);
    const color = (await repo.listColors())[0];
    const leaf = findByPath(index, 'Schuhe', 'Boots');
    const items = [1, 2].map((n) => makeItem({ categoryId: leaf.id, primaryColorId: color.id, name: 'B' + n }));
    const slot = newSlot();
    const { results } = roll([slot], items, index, null, seq(0));
    const next = rerollOne(results, 0, [slot], items, index);
    expect(next[0].itemId).toBe(items[1].id);
  });
});
