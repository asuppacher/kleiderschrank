import { useSyncExternalStore } from 'react';
import { repository } from '../data';
import type { Category, Color, DiceTemplate, Item, Settings } from '../data/types';
import { DEFAULT_SETTINGS } from '../data/types';
import { CategoryIndex } from '../domain/categoryTree';
import { runDataMigrations } from '../domain/migrations';

/**
 * In-memory snapshot of all metadata (categories, colours, items, templates, settings).
 * Even 2.000 items are small; pictures are loaded separately and lazily.
 * All changes go through the repository, followed by a reload of the snapshot.
 */
export interface AppState {
  status: 'loading' | 'ready' | 'error';
  error?: string;
  categories: Category[];
  colors: Color[];
  /** Newest first. */
  items: Item[];
  templates: DiceTemplate[];
  settings: Settings;
  index: CategoryIndex;
  colorById: Map<string, Color>;
  itemById: Map<string, Item>;
}

function derive(
  categories: Category[],
  colors: Color[],
  items: Item[],
  templates: DiceTemplate[],
  settings: Settings,
): Omit<AppState, 'status' | 'error'> {
  const sortedColors = [...colors].sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, 'de'));
  const sortedItems = [...items].sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0));
  return {
    categories,
    colors: sortedColors,
    items: sortedItems,
    templates: [...templates].sort((a, b) => a.name.localeCompare(b.name, 'de')),
    settings,
    index: new CategoryIndex(categories, items),
    colorById: new Map(sortedColors.map((c) => [c.id, c])),
    itemById: new Map(items.map((i) => [i.id, i])),
  };
}

let state: AppState = {
  status: 'loading',
  ...derive([], [], [], [], DEFAULT_SETTINGS),
};

const listeners = new Set<() => void>();

function setState(next: AppState) {
  state = next;
  applySettings(next.settings);
  listeners.forEach((l) => l());
}

function applySettings(settings: Settings) {
  if (typeof document !== 'undefined') {
    document.documentElement.style.setProperty('--image-bg', settings.imageBackground);
  }
}

export function getState(): AppState {
  return state;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useAppState(): AppState {
  return useSyncExternalStore(subscribe, getState, getState);
}

export async function reloadAll(): Promise<void> {
  const [categories, colors, items, templates, settings] = await Promise.all([
    repository.listCategories(),
    repository.listColors(),
    repository.listItems(),
    repository.listDiceTemplates(),
    repository.getSettings(),
  ]);
  setState({ status: 'ready', ...derive(categories, colors, items, templates, settings) });
}

export async function initStore(): Promise<void> {
  try {
    await repository.init();
    void repository.requestPersistence();
    try {
      await runDataMigrations(repository);
    } catch (err) {
      console.warn('Datenaktualisierung übersprungen', err); // the app must still start
    }
    await reloadAll();
  } catch (err) {
    setState({ ...state, status: 'error', error: err instanceof Error ? err.message : String(err) });
  }
}

/** Runs a change and refreshes the snapshot afterwards (also when the change failed). */
export async function mutate<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } finally {
    await reloadAll();
  }
}
