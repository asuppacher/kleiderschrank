import type { Item } from '../data/types';

/** Normalised key used to group and filter brands ("" = no brand). */
export function brandKey(brand: string | null | undefined): string {
  return (brand ?? '').trim().toLocaleLowerCase('de');
}

export function normalizeBrand(input: string): string | null {
  const trimmed = input.trim().replace(/\s+/g, ' ');
  return trimmed === '' ? null : trimmed;
}

/** "Name (Marke)", or "Name (?)" without a brand. */
export function displayName(item: Pick<Item, 'name' | 'brand'>): string {
  return `${item.name} (${item.brand ?? '?'})`;
}

/** Lower case and without diacritics, for tolerant searching. */
export function foldText(text: string): string {
  return text
    .toLocaleLowerCase('de')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}

export function matchesSearch(item: Pick<Item, 'name' | 'brand'>, query: string): boolean {
  const terms = foldText(query).split(/\s+/).filter(Boolean);
  if (terms.length === 0) return true;
  const haystack = foldText(`${item.name} ${item.brand ?? ''}`);
  return terms.every((term) => haystack.includes(term));
}

export interface BrandEntry {
  key: string;
  label: string;
  count: number;
}

/** All brands in use, with the most frequent spelling as label. */
export function listBrands(items: Item[]): BrandEntry[] {
  const byKey = new Map<string, { count: number; spellings: Map<string, number> }>();
  for (const item of items) {
    const key = brandKey(item.brand);
    const entry = byKey.get(key) ?? { count: 0, spellings: new Map() };
    entry.count += 1;
    if (item.brand) entry.spellings.set(item.brand, (entry.spellings.get(item.brand) ?? 0) + 1);
    byKey.set(key, entry);
  }
  const out: BrandEntry[] = [];
  for (const [key, entry] of byKey) {
    let label = '?';
    let best = -1;
    for (const [spelling, n] of entry.spellings) {
      if (n > best) {
        best = n;
        label = spelling;
      }
    }
    out.push({ key, label, count: entry.count });
  }
  return out.sort((a, b) => {
    if (a.key === '') return 1;
    if (b.key === '') return -1;
    return a.label.localeCompare(b.label, 'de');
  });
}

/** Brand suggestions while typing. */
export function suggestBrands(items: Item[], input: string, limit = 6): string[] {
  const q = foldText(input.trim());
  if (!q) return [];
  return listBrands(items)
    .filter((b) => b.key !== '' && foldText(b.label).includes(q) && foldText(b.label) !== q)
    .sort((a, b) => {
      const aStarts = foldText(a.label).startsWith(q) ? 0 : 1;
      const bStarts = foldText(b.label).startsWith(q) ? 0 : 1;
      return aStarts - bStarts || b.count - a.count;
    })
    .slice(0, limit)
    .map((b) => b.label);
}
