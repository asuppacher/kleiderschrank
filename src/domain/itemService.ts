import type { Repository } from '../data/repository';
import type { Condition, Item } from '../data/types';
import { newId, nowIso } from '../data/types';
import { CategoryIndex } from './categoryTree';
import { normalizeBrand } from './itemText';

export interface ItemDraft {
  name: string;
  brand: string;
  condition: Condition;
  primaryColorId: string | null;
  secondaryColorId: string | null;
  categoryId: string | null;
}

export type DraftProblem = 'name' | 'primaryColor' | 'category';

export function emptyDraft(categoryId: string | null = null): ItemDraft {
  return { name: '', brand: '', condition: 'new', primaryColorId: null, secondaryColorId: null, categoryId };
}

export function draftFromItem(item: Item): ItemDraft {
  return {
    name: item.name,
    brand: item.brand ?? '',
    condition: item.condition,
    primaryColorId: item.primaryColorId,
    secondaryColorId: item.secondaryColorId,
    categoryId: item.categoryId,
  };
}

/** Required: name, primary colour and a category of the lowest level. */
export function draftProblems(draft: ItemDraft, index: CategoryIndex, colorIds: Set<string>): DraftProblem[] {
  const problems: DraftProblem[] = [];
  if (!draft.name.trim()) problems.push('name');
  if (!draft.primaryColorId || !colorIds.has(draft.primaryColorId)) problems.push('primaryColor');
  if (!draft.categoryId || !index.get(draft.categoryId) || !index.isLeaf(draft.categoryId)) problems.push('category');
  return problems;
}

export class ItemError extends Error {}

async function validated(repo: Repository, draft: ItemDraft) {
  const [categories, colors] = await Promise.all([repo.listCategories(), repo.listColors()]);
  const index = new CategoryIndex(categories);
  const problems = draftProblems(draft, index, new Set(colors.map((c) => c.id)));
  if (problems.length) throw new ItemError('invalid: ' + problems.join(', '));
  const secondary =
    draft.secondaryColorId && draft.secondaryColorId !== draft.primaryColorId && colors.some((c) => c.id === draft.secondaryColorId)
      ? draft.secondaryColorId
      : null;
  return {
    name: draft.name.trim().replace(/\s+/g, ' '),
    brand: normalizeBrand(draft.brand),
    condition: draft.condition,
    primaryColorId: draft.primaryColorId!,
    secondaryColorId: secondary,
    categoryId: draft.categoryId!,
  };
}

export async function createItem(
  repo: Repository,
  draft: ItemDraft,
  image: { full: Blob; thumb: Blob },
  extra: Partial<Pick<Item, 'isSample'>> = {},
): Promise<Item> {
  const fields = await validated(repo, draft);
  const now = nowIso();
  const item: Item = { id: newId(), ...fields, imageId: newId(), createdAt: now, updatedAt: now, ...extra };
  await repo.saveImage(item.imageId, image.full, image.thumb);
  try {
    await repo.saveItems([item]);
  } catch (err) {
    await repo.deleteImages([item.imageId]);
    throw err;
  }
  return item;
}

/** Updates the fields; with `newImage`, the picture is replaced (old one deleted). */
export async function updateItem(
  repo: Repository,
  id: string,
  draft: ItemDraft,
  newImage?: { full: Blob; thumb: Blob },
): Promise<Item> {
  const existing = await repo.getItem(id);
  if (!existing) throw new ItemError('missing');
  const fields = await validated(repo, draft);
  let imageId = existing.imageId;
  if (newImage) {
    imageId = newId();
    await repo.saveImage(imageId, newImage.full, newImage.thumb);
  }
  const updated: Item = { ...existing, ...fields, imageId, updatedAt: nowIso() };
  await repo.saveItems([updated]);
  if (newImage) await repo.deleteImages([existing.imageId]);
  return updated;
}

export async function deleteItem(repo: Repository, id: string): Promise<void> {
  await repo.deleteItems([id]);
}
