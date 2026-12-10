import { describe, expect, it } from 'vitest';
import { zipSync, strToU8 } from 'fflate';
import { crc32, createZip, readZipEntry, readZipIndex } from '../src/backup/zip';
import { applyImport, buildExport, parseImport } from '../src/backup/exportImport';
import { freshRepo, findByPath, indexOf, makeItem } from './helpers';

describe('zip', () => {
  it('computes the standard CRC-32', () => {
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926);
  });

  it('round-trips stored entries', async () => {
    const blob = await createZip([
      { name: 'data.json', data: new Blob(['{"a":1}']) },
      { name: 'images/ä.webp', data: new Blob([new Uint8Array([1, 2, 3, 4])]) },
    ]);
    const index = await readZipIndex(blob);
    expect([...index.keys()]).toEqual(['data.json', 'images/ä.webp']);
    expect(await (await readZipEntry(blob, index.get('data.json')!)).text()).toBe('{"a":1}');
    const img = new Uint8Array(await (await readZipEntry(blob, index.get('images/ä.webp')!)).arrayBuffer());
    expect([...img]).toEqual([1, 2, 3, 4]);
  });

  it('reads deflated archives made by other tools', async () => {
    const zipped = zipSync({ 'data.json': strToU8('{"hello":"welt"}'.repeat(50)) }, { level: 9 });
    const blob = new Blob([zipped]);
    const index = await readZipIndex(blob);
    expect(index.get('data.json')!.method).toBe(8);
    expect((await (await readZipEntry(blob, index.get('data.json')!)).text()).startsWith('{"hello":"welt"}')).toBe(true);
  });
});

describe('export and import', () => {
  it('restores everything from an export', async () => {
    const source = await freshRepo();
    const index = await indexOf(source);
    const color = (await source.listColors())[0];
    const leaf = findByPath(index, 'Schuhe', 'Boots');
    const item = makeItem({ categoryId: leaf.id, primaryColorId: color.id, name: 'Chelsea Boots', brand: 'Acne' });
    await source.saveImage(item.imageId, new Blob(['FULL'], { type: 'image/webp' }), new Blob(['THUMB'], { type: 'image/webp' }));
    await source.saveItems([item]);
    await source.saveSettings({ imageBackground: '#ffffff' });

    const result = await buildExport(source, '0.0.0-test');
    expect(result.itemCount).toBe(1);

    const target = await freshRepo();
    const parsed = await parseImport(result.blob);
    expect(parsed.data.schemaVersion).toBe(1);
    await applyImport(target, parsed, async (b) => b);

    const items = await target.listItems();
    expect(items).toHaveLength(1);
    expect(items[0].name).toBe('Chelsea Boots');
    expect(await (await target.getImage(item.imageId))!.text()).toBe('FULL');
    expect(await (await target.getThumb(item.imageId))!.text()).toBe('THUMB');
    expect((await target.listCategories()).length).toBe(index.categories.length);
    expect((await target.getSettings()).imageBackground).toBe('#ffffff');
  });

  it('rejects foreign files and newer versions', async () => {
    const foreign = await createZip([{ name: 'data.json', data: new Blob(['{"x":1}']) }]);
    await expect(parseImport(foreign)).rejects.toThrow('kein Export');
    const newer = await createZip([
      { name: 'data.json', data: new Blob([JSON.stringify({ format: 'kleiderschrank-export', schemaVersion: 99, categories: [], colors: [], items: [] })]) },
    ]);
    await expect(parseImport(newer)).rejects.toThrow('neueren Version');
    await expect(parseImport(new Blob(['nonsense']))).rejects.toThrow('ZIP');
  });
});
