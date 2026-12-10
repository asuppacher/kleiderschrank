import { useSyncExternalStore } from 'react';

/**
 * Minimal hash router. Hash URLs work on GitHub Pages without server rules
 * and keep the current screen across reloads of the installed web app.
 */
export interface Route {
  parts: string[];
  params: URLSearchParams;
}

const ROUTE_EVENT = 'app:route';

function readHash(): string {
  return window.location.hash;
}

function subscribe(cb: () => void): () => void {
  window.addEventListener('hashchange', cb);
  window.addEventListener('popstate', cb);
  window.addEventListener(ROUTE_EVENT, cb);
  return () => {
    window.removeEventListener('hashchange', cb);
    window.removeEventListener('popstate', cb);
    window.removeEventListener(ROUTE_EVENT, cb);
  };
}

export function parseRoute(hash: string): Route {
  const raw = hash.replace(/^#\/?/, '');
  const [path, query] = raw.split('?');
  return {
    parts: path ? path.split('/').filter(Boolean).map(decodeURIComponent) : [],
    params: new URLSearchParams(query ?? ''),
  };
}

export function useRoute(): Route {
  const hash = useSyncExternalStore(subscribe, readHash, readHash);
  return parseRoute(hash);
}

function historyIndex(): number {
  const state = window.history.state as { idx?: number } | null;
  return state?.idx ?? 0;
}

export function navigate(path: string, opts: { replace?: boolean } = {}): void {
  const url = '#/' + path.replace(/^[#/]+/, '');
  if (url === window.location.hash) return;
  if (opts.replace) {
    window.history.replaceState({ idx: historyIndex() }, '', url);
  } else {
    window.history.pushState({ idx: historyIndex() + 1 }, '', url);
  }
  window.dispatchEvent(new Event(ROUTE_EVENT));
}

/** Goes back within the app; falls back to the given path if there is no in-app history. */
export function goBack(fallback: string): void {
  if (historyIndex() > 0) {
    window.history.back();
  } else {
    navigate(fallback, { replace: true });
  }
}

export function currentPath(): string {
  return window.location.hash.replace(/^#\/?/, '');
}

/** Tabs of the app; each keeps its own last location. */
export type TabId = 'collection' | 'add' | 'dice' | 'settings';

export function tabOf(parts: string[]): TabId {
  switch (parts[0]) {
    case 'add':
      return 'add';
    case 'dice':
      return 'dice';
    case 'settings':
      return 'settings';
    default:
      return 'collection';
  }
}

export const tabRoots: Record<TabId, string> = { collection: '', add: 'add', dice: 'dice', settings: 'settings' };

const lastPathPerTab = new Map<TabId, string>();

export function rememberTabPath(tab: TabId, path: string) {
  lastPathPerTab.set(tab, path);
}

export function lastTabPath(tab: TabId): string {
  return lastPathPerTab.get(tab) ?? tabRoots[tab];
}
