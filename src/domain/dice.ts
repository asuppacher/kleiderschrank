import type { DiceSlot, Item, ItemFilter } from '../data/types';
import { emptyFilter, newId } from '../data/types';
import type { CategoryIndex } from './categoryTree';
import { matchesFilter } from './filter';

/**
 * Dice rules:
 * - Every slot has its own filter and a count.
 * - No item appears twice in one roll (held items included).
 * - Held results stay, everything else is rolled again.
 */
export interface DiceResult {
  slotId: string;
  /** Position within the slot (0 … count-1). */
  position: number;
  itemId: string | null;
  held: boolean;
}

export interface SlotProblem {
  slotId: string;
  kind: 'empty' | 'tooFew';
  available: number;
  wanted: number;
}

export type Random = () => number;

/** Uniform random number in [0, 1) from the crypto API. */
export const cryptoRandom: Random = () => {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0] / 0x1_0000_0000;
};

export function newSlot(filter: ItemFilter = emptyFilter()): DiceSlot {
  return { id: newId(), count: 1, filter };
}

export function candidates(slot: DiceSlot, items: Item[], index: CategoryIndex): Item[] {
  return items.filter((i) => matchesFilter(i, slot.filter, index));
}

function pickOne(pool: Item[], random: Random): Item {
  return pool[Math.floor(random() * pool.length)];
}

export function roll(
  slots: DiceSlot[],
  items: Item[],
  index: CategoryIndex,
  previous: DiceResult[] | null,
  random: Random = cryptoRandom,
): { results: DiceResult[]; problems: SlotProblem[] } {
  const itemIds = new Set(items.map((i) => i.id));
  const heldByKey = new Map<string, DiceResult>();
  for (const r of previous ?? []) {
    if (r.held && r.itemId && itemIds.has(r.itemId)) heldByKey.set(`${r.slotId}#${r.position}`, r);
  }
  const used = new Set<string>();
  for (const r of heldByKey.values()) used.add(r.itemId!);

  const results: DiceResult[] = [];
  const problems: SlotProblem[] = [];
  for (const slot of slots) {
    const pool = candidates(slot, items, index);
    let missing = 0;
    for (let position = 0; position < slot.count; position++) {
      const held = heldByKey.get(`${slot.id}#${position}`);
      if (held) {
        results.push(held);
        continue;
      }
      const free = pool.filter((i) => !used.has(i.id));
      if (free.length === 0) {
        results.push({ slotId: slot.id, position, itemId: null, held: false });
        missing++;
        continue;
      }
      const item = pickOne(free, random);
      used.add(item.id);
      results.push({ slotId: slot.id, position, itemId: item.id, held: false });
    }
    if (missing > 0) {
      problems.push({ slotId: slot.id, kind: pool.length === 0 ? 'empty' : 'tooFew', available: pool.length, wanted: slot.count });
    }
  }
  return { results, problems };
}

/** Rolls a single result again; prefers a different item when one is available. */
export function rerollOne(
  results: DiceResult[],
  target: number,
  slots: DiceSlot[],
  items: Item[],
  index: CategoryIndex,
  random: Random = cryptoRandom,
): DiceResult[] {
  const current = results[target];
  const slot = slots.find((s) => s.id === current.slotId);
  if (!slot) return results;
  const others = new Set(results.filter((_, i) => i !== target).map((r) => r.itemId).filter(Boolean) as string[]);
  const pool = candidates(slot, items, index).filter((i) => !others.has(i.id));
  if (pool.length === 0) return results.map((r, i) => (i === target ? { ...r, itemId: null, held: false } : r));
  const fresh = pool.filter((i) => i.id !== current.itemId);
  const item = pickOne(fresh.length ? fresh : pool, random);
  return results.map((r, i) => (i === target ? { ...r, itemId: item.id, held: false } : r));
}

/** Drops references to deleted categories and colours (e.g. in old templates). */
export function cleanFilter(filter: ItemFilter, index: CategoryIndex, colorIds: Set<string>): ItemFilter {
  const marks = Object.fromEntries(Object.entries(filter.categoryMarks).filter(([id]) => index.get(id)));
  return { ...filter, categoryMarks: marks, colorIds: filter.colorIds.filter((id) => colorIds.has(id)) };
}
