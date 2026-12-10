import type { Repository } from '../data/repository';
import type { Category, Color, DiceTemplate, Item, Settings } from '../data/types';
import { DEFAULT_SETTINGS, SCHEMA_VERSION } from '../data/types';
import { createZip, readZipEntry, readZipIndex, type ZipEntry, type ZipInput } from './zip';

/**
 * Export format (documented in docs/export-format.md):
 *   data.json                 all metadata, with schemaVersion
 *   images/<imageId>.webp     stored picture (max. 1.600 px)
 *   images/thumbs/<imageId>.webp  preview (≈400 px)
 *   LIESMICH.txt              short description of the format
 */
export const EXPORT_FORMAT = 'kleiderschrank-export';

export interface ExportData {
  format: typeof EXPORT_FORMAT;
  schemaVersion: number;
  exportedAt: string;
  app: { name: string; version: string };
  settings: Settings;
  categories: Category[];
  colors: Color[];
  items: Item[];
  diceTemplates: DiceTemplate[];
}

export const fullImagePath = (imageId: string) => `images/${imageId}.webp`;
export const thumbImagePath = (imageId: string) => `images/thumbs/${imageId}.webp`;

const README = `Kleiderschrank – Export
=======================

data.json
  Alle Daten als JSON (schemaVersion ${SCHEMA_VERSION}): Kategorien, Farben, Teile,
  Würfel-Vorlagen und Einstellungen. Datumsangaben im Format ISO 8601.

images/<imageId>.webp
  Bild eines Teils (WebP mit transparentem Hintergrund, längste Kante max. 1.600 px).
  Ein Teil verweist über "imageId" auf sein Bild.

images/thumbs/<imageId>.webp
  Vorschaubild (ca. 400 px).

Zum Wiederherstellen in der App: Einstellungen › Importieren.
`;

export interface ExportResult {
  blob: Blob;
  fileName: string;
  itemCount: number;
}

export function exportFileName(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `kleiderschrank-export-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}.zip`;
}

export async function buildExport(
  repo: Repository,
  appVersion: string,
  onProgress?: (done: number, total: number) => void,
): Promise<ExportResult> {
  const [settings, categories, colors, items, diceTemplates] = await Promise.all([
    repo.getSettings(),
    repo.listCategories(),
    repo.listColors(),
    repo.listItems(),
    repo.listDiceTemplates(),
  ]);
  const data: ExportData = {
    format: EXPORT_FORMAT,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    app: { name: 'Kleiderschrank', version: appVersion },
    settings,
    categories: [...categories].sort((a, b) => (a.parentId ?? '').localeCompare(b.parentId ?? '') || a.sortOrder - b.sortOrder),
    colors: [...colors].sort((a, b) => a.sortOrder - b.sortOrder),
    items: [...items].sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    diceTemplates,
  };

  const entries: ZipInput[] = [
    { name: 'data.json', data: new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }) },
    { name: 'LIESMICH.txt', data: new Blob([README], { type: 'text/plain' }) },
  ];
  // Pictures are fetched lazily one by one while the archive is assembled.
  const total = items.length;
  let done = 0;
  for (const item of data.items) {
    const [full, thumb] = await Promise.all([repo.getImage(item.imageId), repo.getThumb(item.imageId)]);
    if (full) entries.push({ name: fullImagePath(item.imageId), data: full });
    if (thumb) entries.push({ name: thumbImagePath(item.imageId), data: thumb });
    onProgress?.(++done, total * 2);
  }
  const blob = await createZip(entries, (n, all) => onProgress?.(total + Math.round((n / all) * total), total * 2));
  return { blob, fileName: exportFileName(), itemCount: items.length };
}

export interface ParsedImport {
  file: Blob;
  data: ExportData;
  entries: Map<string, ZipEntry>;
}

export class ImportError extends Error {}

/** Brings older export versions up to the current schema (none needed yet). */
function migrate(raw: ExportData): ExportData {
  return raw;
}

function isObj(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null;
}

/** Reads and checks an export ZIP. Nothing is changed yet. */
export async function parseImport(file: Blob): Promise<ParsedImport> {
  let entries: Map<string, ZipEntry>;
  try {
    entries = await readZipIndex(file);
  } catch (err) {
    throw new ImportError(err instanceof Error ? err.message : String(err));
  }
  const dataEntry = entries.get('data.json');
  if (!dataEntry) throw new ImportError('In der ZIP-Datei fehlt data.json.');
  let raw: unknown;
  try {
    raw = JSON.parse(await (await readZipEntry(file, dataEntry)).text());
  } catch {
    throw new ImportError('data.json ist nicht lesbar.');
  }
  if (!isObj(raw) || raw.format !== EXPORT_FORMAT) throw new ImportError('Das ist kein Export dieser App.');
  if (typeof raw.schemaVersion !== 'number') throw new ImportError('schemaVersion fehlt.');
  if (raw.schemaVersion > SCHEMA_VERSION) {
    throw new ImportError('Der Export stammt aus einer neueren Version der App. Bitte zuerst die App aktualisieren.');
  }
  for (const key of ['categories', 'colors', 'items'] as const) {
    if (!Array.isArray(raw[key])) throw new ImportError(`${key} fehlt in data.json.`);
  }
  const data = migrate({
    ...(raw as unknown as ExportData),
    diceTemplates: Array.isArray(raw.diceTemplates) ? (raw.diceTemplates as DiceTemplate[]) : [],
    settings: { ...DEFAULT_SETTINGS, ...(isObj(raw.settings) ? (raw.settings as Partial<Settings>) : {}) },
  });

  const categoryIds = new Set(data.categories.map((c) => c.id));
  const colorIds = new Set(data.colors.map((c) => c.id));
  for (const c of data.categories) {
    if (typeof c.id !== 'string' || typeof c.name !== 'string') throw new ImportError('Ungültige Kategorie in data.json.');
    if (c.parentId !== null && !categoryIds.has(c.parentId)) throw new ImportError(`Kategorie „${c.name}“ verweist auf eine fehlende Oberkategorie.`);
  }
  for (const i of data.items) {
    if (typeof i.id !== 'string' || typeof i.name !== 'string' || typeof i.imageId !== 'string') {
      throw new ImportError('Ungültiges Teil in data.json.');
    }
    if (!categoryIds.has(i.categoryId)) throw new ImportError(`„${i.name}“ verweist auf eine fehlende Kategorie.`);
    if (!colorIds.has(i.primaryColorId)) throw new ImportError(`„${i.name}“ verweist auf eine fehlende Farbe.`);
    if (!entries.has(fullImagePath(i.imageId))) throw new ImportError(`Das Bild zu „${i.name}“ fehlt im Export.`);
  }
  return { file, data, entries };
}

/**
 * Replaces all data with the import. Everything is checked by parseImport beforehand.
 * Missing previews are rebuilt by the caller-supplied `makeThumb`.
 */
export async function applyImport(
  repo: Repository,
  parsed: ParsedImport,
  makeThumb: (full: Blob) => Promise<Blob>,
  onProgress?: (done: number, total: number) => void,
): Promise<void> {
  const { data, entries, file } = parsed;
  await repo.clearAll();
  await repo.saveSettings(data.settings);
  await repo.saveCategories(data.categories);
  await repo.saveColors(data.colors);
  for (const template of data.diceTemplates) await repo.saveDiceTemplate(template);

  const total = data.items.length;
  let done = 0;
  const batch: Item[] = [];
  for (const item of data.items) {
    const full = await readZipEntry(file, entries.get(fullImagePath(item.imageId))!, 'image/webp');
    const thumbEntry = entries.get(thumbImagePath(item.imageId));
    const thumb = thumbEntry ? await readZipEntry(file, thumbEntry, 'image/webp') : await makeThumb(full);
    await repo.saveImage(item.imageId, full, thumb);
    batch.push({ ...item, secondaryColorId: item.secondaryColorId ?? null, brand: item.brand ?? null });
    if (batch.length >= 50) await repo.saveItems(batch.splice(0));
    onProgress?.(++done, total);
  }
  if (batch.length) await repo.saveItems(batch);
}
