import Dexie, { type Table } from 'dexie';
import type { Repository } from './repository';
import type { Category, Color, DiceTemplate, Item, Settings } from './types';
import { DEFAULT_SETTINGS, SCHEMA_VERSION } from './types';
import { buildStartCategories, buildStartColors } from './seed';

interface BlobRecord {
  id: string;
  blob: Blob;
}

interface KeyValue {
  key: string;
  value: unknown;
}

class WardrobeDb extends Dexie {
  categories!: Table<Category, string>;
  colors!: Table<Color, string>;
  items!: Table<Item, string>;
  images!: Table<BlobRecord, string>;
  thumbs!: Table<BlobRecord, string>;
  diceTemplates!: Table<DiceTemplate, string>;
  settings!: Table<KeyValue, string>;
  meta!: Table<KeyValue, string>;

  constructor(name: string) {
    super(name);
    // Dexie version 1 = schemaVersion 1. Future changes: add db.version(n).upgrade(...)
    this.version(1).stores({
      categories: 'id, parentId',
      colors: 'id',
      items: 'id, categoryId, createdAt',
      images: 'id',
      thumbs: 'id',
      diceTemplates: 'id',
      settings: 'key',
      meta: 'key',
    });
  }
}

export class DexieRepository implements Repository {
  private db: WardrobeDb;

  constructor(name = 'kleiderschrank') {
    this.db = new WardrobeDb(name);
  }

  private get allTables() {
    const db = this.db;
    return [db.categories, db.colors, db.items, db.images, db.thumbs, db.diceTemplates, db.settings, db.meta];
  }

  async init(): Promise<void> {
    await this.db.open();
    await this.db.transaction('rw', this.allTables, async () => {
      const seeded = await this.db.meta.get('seeded');
      if (seeded) return;
      await this.db.categories.bulkPut(buildStartCategories());
      await this.db.colors.bulkPut(buildStartColors());
      await this.db.settings.put({ key: 'settings', value: DEFAULT_SETTINGS });
      await this.db.meta.put({ key: 'schemaVersion', value: SCHEMA_VERSION });
      await this.db.meta.put({ key: 'seeded', value: true });
    });
  }

  async requestPersistence(): Promise<boolean> {
    try {
      if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
        if (await navigator.storage.persisted()) return true;
        return await navigator.storage.persist();
      }
    } catch {
      // not supported – nothing to do
    }
    return false;
  }

  transaction<T>(work: () => Promise<T>): Promise<T> {
    return this.db.transaction('rw', this.allTables, work);
  }

  listCategories() {
    return this.db.categories.toArray();
  }
  async saveCategories(categories: Category[]) {
    await this.db.categories.bulkPut(categories);
  }
  async deleteCategory(id: string) {
    await this.db.categories.delete(id);
  }

  listColors() {
    return this.db.colors.toArray();
  }
  async saveColors(colors: Color[]) {
    await this.db.colors.bulkPut(colors);
  }
  async deleteColor(id: string) {
    await this.db.colors.delete(id);
  }

  listItems() {
    return this.db.items.toArray();
  }
  getItem(id: string) {
    return this.db.items.get(id);
  }
  async saveItems(items: Item[]) {
    await this.db.items.bulkPut(items);
  }
  async deleteItems(ids: string[]) {
    await this.db.transaction('rw', this.db.items, this.db.images, this.db.thumbs, async () => {
      const items = await this.db.items.bulkGet(ids);
      const imageIds = items.filter((i): i is Item => !!i).map((i) => i.imageId);
      await this.db.items.bulkDelete(ids);
      await this.db.images.bulkDelete(imageIds);
      await this.db.thumbs.bulkDelete(imageIds);
    });
  }

  async saveImage(id: string, full: Blob, thumb: Blob) {
    await this.db.transaction('rw', this.db.images, this.db.thumbs, async () => {
      await this.db.images.put({ id, blob: full });
      await this.db.thumbs.put({ id, blob: thumb });
    });
  }
  async getImage(id: string) {
    return (await this.db.images.get(id))?.blob;
  }
  async getThumb(id: string) {
    return (await this.db.thumbs.get(id))?.blob;
  }
  async deleteImages(ids: string[]) {
    await this.db.transaction('rw', this.db.images, this.db.thumbs, async () => {
      await this.db.images.bulkDelete(ids);
      await this.db.thumbs.bulkDelete(ids);
    });
  }
  async listImageIds() {
    return (await this.db.images.toCollection().primaryKeys()) as string[];
  }

  listDiceTemplates() {
    return this.db.diceTemplates.toArray();
  }
  async saveDiceTemplate(template: DiceTemplate) {
    await this.db.diceTemplates.put(template);
  }
  async deleteDiceTemplate(id: string) {
    await this.db.diceTemplates.delete(id);
  }

  async getSettings(): Promise<Settings> {
    const row = await this.db.settings.get('settings');
    return { ...DEFAULT_SETTINGS, ...((row?.value as Partial<Settings>) ?? {}) };
  }
  async saveSettings(settings: Settings) {
    await this.db.settings.put({ key: 'settings', value: settings });
  }

  async getMeta(key: string) {
    return (await this.db.meta.get(key))?.value;
  }
  async setMeta(key: string, value: unknown) {
    await this.db.meta.put({ key, value });
  }

  async clearAll() {
    await this.db.transaction('rw', this.allTables, async () => {
      await Promise.all(
        [
          this.db.categories,
          this.db.colors,
          this.db.items,
          this.db.images,
          this.db.thumbs,
          this.db.diceTemplates,
          this.db.settings,
        ].map((t) => t.clear()),
      );
      // keep meta.seeded so the start data is not re-created after an import
      await this.db.meta.put({ key: 'seeded', value: true });
      await this.db.meta.put({ key: 'schemaVersion', value: SCHEMA_VERSION });
    });
  }

  /** For tests only. */
  async destroy() {
    await this.db.delete();
  }
}
