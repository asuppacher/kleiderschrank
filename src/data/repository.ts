import type { Category, Color, DiceTemplate, Item, Settings } from './types';

/**
 * The single gateway to stored data. The user interface and the domain logic never talk to
 * IndexedDB directly, so the storage can later be replaced (planned: Supabase) without
 * touching the interface.
 */
export interface Repository {
  /** Opens the storage and creates the start data on the very first launch. */
  init(): Promise<void>;
  /** Asks the browser to keep the data permanently (navigator.storage.persist). */
  requestPersistence(): Promise<boolean>;
  /** Runs several operations atomically. */
  transaction<T>(work: () => Promise<T>): Promise<T>;

  listCategories(): Promise<Category[]>;
  saveCategories(categories: Category[]): Promise<void>;
  deleteCategory(id: string): Promise<void>;

  listColors(): Promise<Color[]>;
  saveColors(colors: Color[]): Promise<void>;
  deleteColor(id: string): Promise<void>;

  listItems(): Promise<Item[]>;
  getItem(id: string): Promise<Item | undefined>;
  saveItems(items: Item[]): Promise<void>;
  /** Deletes the item together with its pictures. */
  deleteItems(ids: string[]): Promise<void>;

  saveImage(id: string, full: Blob, thumb: Blob): Promise<void>;
  getImage(id: string): Promise<Blob | undefined>;
  getThumb(id: string): Promise<Blob | undefined>;
  deleteImages(ids: string[]): Promise<void>;
  listImageIds(): Promise<string[]>;

  listDiceTemplates(): Promise<DiceTemplate[]>;
  saveDiceTemplate(template: DiceTemplate): Promise<void>;
  deleteDiceTemplate(id: string): Promise<void>;

  getSettings(): Promise<Settings>;
  saveSettings(settings: Settings): Promise<void>;

  /** Small internal markers, e.g. which one-time data updates already ran. Kept by clearAll. */
  getMeta(key: string): Promise<unknown>;
  setMeta(key: string, value: unknown): Promise<void>;

  /** Removes all data (used before a full import). */
  clearAll(): Promise<void>;
}
