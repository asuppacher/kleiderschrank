import type { Category, Item } from '../data/types';

/** Read-only index over the category tree for fast look-ups. */
export class CategoryIndex {
  readonly byId = new Map<string, Category>();
  private readonly children = new Map<string | null, Category[]>();
  private readonly directItemCount = new Map<string, number>();
  private readonly totalItemCount = new Map<string, number>();

  constructor(
    readonly categories: Category[],
    items: Item[] = [],
  ) {
    for (const c of categories) {
      this.byId.set(c.id, c);
      const list = this.children.get(c.parentId) ?? [];
      list.push(c);
      this.children.set(c.parentId, list);
    }
    for (const list of this.children.values()) {
      list.sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, 'de'));
    }
    for (const item of items) {
      this.directItemCount.set(item.categoryId, (this.directItemCount.get(item.categoryId) ?? 0) + 1);
      for (const id of this.pathIds(item.categoryId)) {
        this.totalItemCount.set(id, (this.totalItemCount.get(id) ?? 0) + 1);
      }
    }
  }

  get(id: string | null | undefined): Category | undefined {
    return id ? this.byId.get(id) : undefined;
  }

  childrenOf(parentId: string | null): Category[] {
    return this.children.get(parentId) ?? [];
  }

  isLeaf(id: string): boolean {
    return this.childrenOf(id).length === 0;
  }

  /** Ids from the top level down to (and including) the given category. */
  pathIds(id: string): string[] {
    const out: string[] = [];
    let current = this.byId.get(id);
    const guard = new Set<string>();
    while (current && !guard.has(current.id)) {
      guard.add(current.id);
      out.unshift(current.id);
      current = current.parentId ? this.byId.get(current.parentId) : undefined;
    }
    return out;
  }

  path(id: string): Category[] {
    return this.pathIds(id).map((pid) => this.byId.get(pid)!);
  }

  pathLabel(id: string, separator = ' › '): string {
    return this.path(id)
      .map((c) => c.name)
      .join(separator);
  }

  /** The category itself and all categories below it. */
  subtreeIds(id: string): Set<string> {
    const out = new Set<string>();
    const stack = [id];
    while (stack.length) {
      const current = stack.pop()!;
      if (out.has(current)) continue;
      out.add(current);
      for (const child of this.childrenOf(current)) stack.push(child.id);
    }
    return out;
  }

  isInSubtree(candidateId: string | null, rootId: string): boolean {
    if (!candidateId) return false;
    return this.pathIds(candidateId).includes(rootId);
  }

  leavesBelow(id: string | null): Category[] {
    const out: Category[] = [];
    const walk = (parentId: string | null) => {
      for (const child of this.childrenOf(parentId)) {
        if (this.isLeaf(child.id)) out.push(child);
        else walk(child.id);
      }
    };
    if (id && this.isLeaf(id)) {
      const self = this.byId.get(id);
      return self ? [self] : [];
    }
    walk(id);
    return out;
  }

  /** Number of items directly in this category. */
  directCount(id: string): number {
    return this.directItemCount.get(id) ?? 0;
  }

  /** Number of items in this category and all categories below it. */
  totalCount(id: string): number {
    return this.totalItemCount.get(id) ?? 0;
  }

  depth(id: string): number {
    return this.pathIds(id).length - 1;
  }
}
