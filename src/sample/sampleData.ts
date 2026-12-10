import type { Repository } from '../data/repository';
import type { Category, Color } from '../data/types';
import { CategoryIndex } from '../domain/categoryTree';
import { createItem } from '../domain/itemService';
import { processImage } from '../images/processImage';
import { t } from '../i18n';

/**
 * "Beispieldaten laden": test items with drawn placeholder pictures, clearly marked with
 * isSample so they can be removed without touching real items.
 */
type Shape = 'top' | 'pants' | 'shoe' | 'round';

function shapeFor(path: Category[]): Shape {
  const names = path.map((c) => c.name.toLowerCase()).join(' ');
  if (/schuh|sneaker|boot/.test(names)) return 'shoe';
  if (/hose|unterteil|jeans|short/.test(names)) return 'pants';
  if (/access|schmuck|uhr|kette|ring|armband|brille|gürtel|kopf|cap|beanie/.test(names)) return 'round';
  return 'top';
}

function draw(shape: Shape, primary: string, secondary: string | null): Promise<Blob> {
  const size = 480;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(size / 100, size / 100);
  ctx.fillStyle = primary;
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 0.8;
  ctx.lineJoin = 'round';
  const poly = (pts: [number, number][]) => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };
  if (shape === 'top') {
    poly([[32, 12], [43, 8], [50, 14], [57, 8], [68, 12], [90, 30], [80, 42], [71, 35], [71, 92], [29, 92], [29, 35], [20, 42], [10, 30]]);
    if (secondary) {
      ctx.fillStyle = secondary;
      ctx.fillRect(29, 56, 42, 8);
    }
  } else if (shape === 'pants') {
    poly([[28, 8], [72, 8], [78, 94], [57, 94], [50, 38], [43, 94], [22, 94]]);
    if (secondary) {
      ctx.fillStyle = secondary;
      ctx.fillRect(28, 8, 44, 6);
    }
  } else if (shape === 'shoe') {
    poly([[12, 46], [36, 44], [52, 58], [86, 64], [90, 76], [12, 76]]);
    if (secondary) {
      ctx.fillStyle = secondary;
      ctx.fillRect(12, 72, 78, 5);
    }
  } else {
    ctx.beginPath();
    ctx.arc(50, 50, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(50, 50, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    if (secondary) {
      ctx.fillStyle = secondary;
      ctx.beginPath();
      ctx.arc(50, 22, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('canvas'))), 'image/png'),
  );
}

function pick<T>(list: T[]): T {
  return list[Math.floor(Math.random() * list.length)];
}

export async function loadSampleData(
  repo: Repository,
  count: number,
  onProgress?: (done: number, total: number) => void,
): Promise<void> {
  const [categories, colors] = await Promise.all([repo.listCategories(), repo.listColors()]);
  const index = new CategoryIndex(categories);
  const leaves = index.leavesBelow(null);
  if (!leaves.length || !colors.length) return;
  const brands = [t.sample.brandA, t.sample.brandB, t.sample.brandC, ''];
  const perCategory = new Map<string, number>();
  const pictures = new Map<string, Promise<Blob>>();

  for (let i = 0; i < count; i++) {
    const leaf = pick(leaves);
    const primary: Color = pick(colors);
    const secondary: Color | null = Math.random() < 0.4 ? pick(colors.filter((c) => c.id !== primary.id)) : null;
    const shape = shapeFor(index.path(leaf.id));
    const key = `${shape}|${primary.hex}|${secondary?.hex ?? ''}`;
    if (!pictures.has(key)) pictures.set(key, draw(shape, primary.hex, secondary?.hex ?? null));
    const png = await pictures.get(key)!;
    const image = await processImage(png);
    const n = (perCategory.get(leaf.id) ?? 0) + 1;
    perCategory.set(leaf.id, n);
    await createItem(
      repo,
      {
        name: t.sample.name(leaf.name, n),
        brand: pick(brands),
        condition: Math.random() < 0.3 ? 'vintage' : 'new',
        primaryColorId: primary.id,
        secondaryColorId: secondary?.id ?? null,
        categoryId: leaf.id,
      },
      image,
      { isSample: true },
    );
    onProgress?.(i + 1, count);
  }
}

export async function removeSampleData(repo: Repository): Promise<number> {
  const items = await repo.listItems();
  const ids = items.filter((i) => i.isSample).map((i) => i.id);
  if (ids.length) await repo.deleteItems(ids);
  return ids.length;
}
