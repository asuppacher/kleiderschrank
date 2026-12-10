import { describe, expect, it } from 'vitest';
import { freshRepo, findByPath, indexOf, makeItem } from './helpers';
import { categoryAllowed, matchesFilter, toggleCategoryMark } from '../src/domain/filter';
import { emptyFilter } from '../src/data/types';
import { displayName, listBrands, matchesSearch, suggestBrands } from '../src/domain/itemText';

describe('filter', () => {
  it('combines groups with and, values with or; colour matches primary or secondary', async () => {
    const repo = await freshRepo();
    const index = await indexOf(repo);
    const [black, white, grey] = (await repo.listColors()).sort((a, b) => a.sortOrder - b.sortOrder);
    const leaf = findByPath(index, 'Schuhe', 'Boots');
    const a = makeItem({ categoryId: leaf.id, primaryColorId: black.id, secondaryColorId: white.id, condition: 'vintage' });
    const b = makeItem({ categoryId: leaf.id, primaryColorId: grey.id, condition: 'new', brand: 'COS' });
    const f = { ...emptyFilter(), colorIds: [white.id] };
    expect(matchesFilter(a, f, index)).toBe(true);
    expect(matchesFilter(b, f, index)).toBe(false);
    const g = { ...emptyFilter(), colorIds: [white.id, grey.id], conditions: ['new' as const] };
    expect(matchesFilter(a, g, index)).toBe(false);
    expect(matchesFilter(b, g, index)).toBe(true);
    expect(matchesFilter(a, { ...emptyFilter(), brandKeys: [''] }, index)).toBe(true);
    expect(matchesFilter(b, { ...emptyFilter(), brandKeys: ['cos'] }, index)).toBe(true);
  });

  it('includes sub-categories of a selected category and allows excluding single ones', async () => {
    const repo = await freshRepo();
    const index = await indexOf(repo);
    const tops = findByPath(index, 'Oberteile');
    const jackets = findByPath(index, 'Oberteile', 'Jacken');
    const leather = findByPath(index, 'Oberteile', 'Jacken', 'Leder');
    const coats = findByPath(index, 'Oberteile', 'Jacken', 'Mäntel');
    const tank = findByPath(index, 'Oberteile', 'Tanktops');
    const sneaker = findByPath(index, 'Schuhe', 'Sneaker');

    expect(categoryAllowed(sneaker.id, {}, index)).toBe(true); // no selection = all

    let marks = toggleCategoryMark(tops.id, {}, index);
    expect(marks).toEqual({ [tops.id]: 'include' });
    marks = toggleCategoryMark(jackets.id, marks, index);
    marks = toggleCategoryMark(coats.id, marks, index); // re-include one jacket type
    expect(categoryAllowed(tank.id, marks, index)).toBe(true);
    expect(categoryAllowed(leather.id, marks, index)).toBe(false);
    expect(categoryAllowed(coats.id, marks, index)).toBe(true);
    expect(categoryAllowed(sneaker.id, marks, index)).toBe(false);

    marks = toggleCategoryMark(tops.id, marks, index); // deselect parent clears below
    expect(marks).toEqual({});
  });
});

describe('item text', () => {
  it('shows a question mark without brand', () => {
    expect(displayName({ name: 'Wolljacke', brand: null })).toBe('Wolljacke (?)');
    expect(displayName({ name: 'Wolljacke', brand: 'COS' })).toBe('Wolljacke (COS)');
  });
  it('searches name and brand tolerant of case and accents', () => {
    expect(matchesSearch({ name: 'Weiße Bluse', brand: 'Acne' }, 'weisse')).toBe(false);
    expect(matchesSearch({ name: 'Weiße Bluse', brand: 'Acne' }, 'WEIß acne')).toBe(true);
    expect(matchesSearch({ name: 'Café Shirt', brand: null }, 'cafe')).toBe(true);
  });
  it('groups brands case-insensitively and suggests them', () => {
    const base = { categoryId: 'x', primaryColorId: 'y' };
    const items = [
      makeItem({ ...base, brand: 'COS' }),
      makeItem({ ...base, brand: 'COS' }),
      makeItem({ ...base, brand: 'Cos' }),
      makeItem({ ...base, brand: 'Levi’s' }),
      makeItem({ ...base, brand: null }),
    ];
    const brands = listBrands(items);
    expect(brands.map((b) => [b.label, b.count])).toEqual([
      ['COS', 3],
      ['Levi’s', 1],
      ['?', 1],
    ]);
    expect(suggestBrands(items, 'le')).toEqual(['Levi’s']);
    expect(suggestBrands(items, 'cos')).toEqual([]); // exact match needs no suggestion
  });
});
