import type { Repository } from '../data/repository';
import type { Color } from '../data/types';
import { newId, nowIso } from '../data/types';

export class ColorError extends Error {}

function cleanName(name: string): string {
  const trimmed = name.trim().replace(/\s+/g, ' ');
  if (!trimmed) throw new ColorError('empty-name');
  return trimmed;
}

export async function addColor(repo: Repository, name: string, hex: string): Promise<Color> {
  const colors = await repo.listColors();
  const color: Color = {
    id: newId(),
    name: cleanName(name),
    hex,
    sortOrder: colors.length ? Math.max(...colors.map((c) => c.sortOrder)) + 1 : 0,
  };
  await repo.saveColors([color]);
  return color;
}

export async function updateColor(repo: Repository, id: string, name: string, hex: string): Promise<void> {
  const colors = await repo.listColors();
  const color = colors.find((c) => c.id === id);
  if (!color) throw new ColorError('missing');
  await repo.saveColors([{ ...color, name: cleanName(name), hex }]);
}

export async function reorderColor(repo: Repository, id: string, direction: -1 | 1): Promise<void> {
  await repo.transaction(async () => {
    const colors = (await repo.listColors()).sort((a, b) => a.sortOrder - b.sortOrder);
    const pos = colors.findIndex((c) => c.id === id);
    const target = pos + direction;
    if (pos < 0 || target < 0 || target >= colors.length) return;
    [colors[pos], colors[target]] = [colors[target], colors[pos]];
    await repo.saveColors(colors.map((c, i) => ({ ...c, sortOrder: i })));
  });
}

export function colorUsage(items: { primaryColorId: string; secondaryColorId: string | null }[], id: string) {
  let primary = 0;
  let secondary = 0;
  for (const i of items) {
    if (i.primaryColorId === id) primary++;
    if (i.secondaryColorId === id) secondary++;
  }
  return { primary, secondary };
}

/**
 * Deletes a colour. Items using it get `replacementId` instead; as secondary colour the
 * replacement may be null ("keine"). A primary colour can never become empty.
 */
export async function deleteColor(repo: Repository, id: string, replacementId: string | null): Promise<void> {
  await repo.transaction(async () => {
    const [colors, items] = await Promise.all([repo.listColors(), repo.listItems()]);
    if (colors.length <= 1) throw new ColorError('last-color');
    const usage = colorUsage(items, id);
    if (usage.primary > 0 && (!replacementId || replacementId === id)) throw new ColorError('replacement-required');
    if (replacementId && !colors.some((c) => c.id === replacementId && c.id !== id)) {
      throw new ColorError('invalid-replacement');
    }
    const now = nowIso();
    const changed = items
      .filter((i) => i.primaryColorId === id || i.secondaryColorId === id)
      .map((i) => {
        const primary = i.primaryColorId === id ? replacementId! : i.primaryColorId;
        let secondary = i.secondaryColorId === id ? replacementId : i.secondaryColorId;
        if (secondary === primary) secondary = null;
        return { ...i, primaryColorId: primary, secondaryColorId: secondary, updatedAt: now };
      });
    if (changed.length) await repo.saveItems(changed);
    await repo.deleteColor(id);
  });
}
