/** Version of the data model. Raise only together with a migration. */
export const SCHEMA_VERSION = 1;

export type Condition = 'new' | 'vintage';

export interface Category {
  id: string;
  name: string;
  parentId: string | null;
  sortOrder: number;
}

export interface Color {
  id: string;
  name: string;
  /** CSS hex colour, e.g. "#1f2d4f". */
  hex: string;
  sortOrder: number;
}

export interface Item {
  id: string;
  name: string;
  /** null = no brand entered (displayed as "?"). */
  brand: string | null;
  condition: Condition;
  primaryColorId: string;
  secondaryColorId: string | null;
  /** Always a category without sub-categories (leaf). */
  categoryId: string;
  imageId: string;
  /** Set only for items created by "Beispieldaten laden". */
  isSample?: boolean;
  /** ISO 8601 timestamps. */
  createdAt: string;
  updatedAt: string;
}

export type CategoryMark = 'include' | 'exclude';

export interface ItemFilter {
  /** Explicit include/exclude marks in the category tree (dice only). Empty = all categories. */
  categoryMarks: Record<string, CategoryMark>;
  colorIds: string[];
  /** Normalised brand keys (see brandKey); "" = items without brand. */
  brandKeys: string[];
  conditions: Condition[];
}

export interface DiceSlot {
  id: string;
  count: number;
  filter: ItemFilter;
}

export interface DiceTemplate {
  id: string;
  name: string;
  slots: DiceSlot[];
  createdAt: string;
  updatedAt: string;
}

export interface Settings {
  /** Display background behind item pictures; never burned into the images. */
  imageBackground: string;
}

export const DEFAULT_SETTINGS: Settings = {
  imageBackground: '#000000',
};

export function emptyFilter(): ItemFilter {
  return { categoryMarks: {}, colorIds: [], brandKeys: [], conditions: [] };
}

export function newId(): string {
  return crypto.randomUUID();
}

export function nowIso(): string {
  return new Date().toISOString();
}
