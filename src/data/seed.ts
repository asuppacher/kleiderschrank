import type { Category, Color } from './types';
import { newId } from './types';

/** Start categories, agreed in the chat. Created once on first launch; freely editable afterwards. */
interface SeedNode {
  name: string;
  children?: SeedNode[];
}

const leaves = (...names: string[]): SeedNode[] => names.map((name) => ({ name }));

export const START_CATEGORIES: SeedNode[] = [
  {
    name: 'Oberteile',
    children: [
      { name: 'Jacken', children: leaves('Stoff (dünn)', 'Stoff (dick)', 'Jeans', 'Leder', 'Mäntel') },
      { name: 'Pullover', children: leaves('Pullover (Standard)', 'Pullover (Strick)', 'Hoodies') },
      {
        name: 'Shirts',
        children: leaves('Langarm', 'T-Shirts (Oversized)', 'T-Shirts (Regular)', 'T-Shirts (Slim)'),
      },
      { name: 'Tanktops' },
      {
        name: 'Hemden',
        children: [{ name: 'Langarm', children: leaves('Formell', 'Casual') }, { name: 'Kurzarm' }],
      },
    ],
  },
  {
    name: 'Unterteile',
    children: [
      { name: 'Lange Hosen', children: leaves('Jeans', 'Cargohosen', 'Stoffhosen', 'Anzughosen') },
      { name: 'Kurze Hosen' },
    ],
  },
  {
    name: 'Schuhe',
    children: leaves('Sneaker', 'Boots', 'Flache Lederschuhe', 'Offene Schuhe'),
  },
  {
    name: 'Accessoires',
    children: [
      { name: 'Schmuck', children: leaves('Uhren', 'Ketten', 'Armbänder', 'Ringe') },
      { name: 'Kopfbedeckungen', children: leaves('Basecaps', 'Beanies', 'Sonstiges') },
      { name: 'Schals' },
      { name: 'Gürtel' },
      { name: 'Sonnenbrillen' },
      { name: 'Sonstiges', children: leaves('Krawatten', 'Fliegen', 'Tücher', 'Sonstiges') },
    ],
  },
  {
    name: 'Anzüge',
    children: leaves('Zweiteiler', 'Sakkos'),
  },
];

export const START_COLORS: { name: string; hex: string }[] = [
  { name: 'Schwarz', hex: '#0b0b0b' },
  { name: 'Weiß', hex: '#f4f3ef' },
  { name: 'Grau', hex: '#8d8d8d' },
  { name: 'Beige', hex: '#d9c4a1' },
  { name: 'Braun', hex: '#7a5232' },
  { name: 'Dunkelblau', hex: '#1f2d52' },
  { name: 'Blau', hex: '#2f6bd8' },
  { name: 'Hellblau', hex: '#9cc8ef' },
  { name: 'Grün', hex: '#3a8f4e' },
  { name: 'Oliv', hex: '#6b7036' },
  { name: 'Rot', hex: '#d23a2f' },
  { name: 'Bordeaux', hex: '#6e1a2b' },
  { name: 'Rosa', hex: '#f2a9bf' },
  { name: 'Lila', hex: '#7d4bb0' },
  { name: 'Gelb', hex: '#f2cf3a' },
  { name: 'Orange', hex: '#ee8030' },
  { name: 'Gold', hex: '#c9a24a' },
  { name: 'Silber', hex: '#c0c4c8' },
];

export function buildStartCategories(): Category[] {
  const out: Category[] = [];
  const walk = (nodes: SeedNode[], parentId: string | null) => {
    nodes.forEach((node, index) => {
      const id = newId();
      out.push({ id, name: node.name, parentId, sortOrder: index });
      if (node.children) walk(node.children, id);
    });
  };
  walk(START_CATEGORIES, null);
  return out;
}

export function buildStartColors(): Color[] {
  return START_COLORS.map((c, index) => ({ id: newId(), name: c.name, hex: c.hex, sortOrder: index }));
}
