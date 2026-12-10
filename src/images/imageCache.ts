import { useEffect, useState } from 'react';
import { repository } from '../data';

/**
 * Object-URL cache for pictures. Previews are kept in a bounded LRU cache, so scrolling
 * through 2.000 items does not keep all of them in memory.
 */
class UrlCache {
  private map = new Map<string, string>();
  private pending = new Map<string, Promise<string | undefined>>();

  constructor(
    private readonly limit: number,
    private readonly load: (id: string) => Promise<Blob | undefined>,
  ) {}

  peek(id: string): string | undefined {
    const url = this.map.get(id);
    if (url) {
      // refresh LRU position
      this.map.delete(id);
      this.map.set(id, url);
    }
    return url;
  }

  get(id: string): Promise<string | undefined> {
    const cached = this.peek(id);
    if (cached) return Promise.resolve(cached);
    let p = this.pending.get(id);
    if (!p) {
      p = this.load(id)
        .then((blob) => {
          if (!blob) return undefined;
          const url = URL.createObjectURL(blob);
          this.map.set(id, url);
          this.evict();
          return url;
        })
        .finally(() => this.pending.delete(id));
      this.pending.set(id, p);
    }
    return p;
  }

  forget(id: string) {
    const url = this.map.get(id);
    if (url) URL.revokeObjectURL(url);
    this.map.delete(id);
  }

  clear() {
    for (const url of this.map.values()) URL.revokeObjectURL(url);
    this.map.clear();
  }

  private evict() {
    while (this.map.size > this.limit) {
      const [oldestId, url] = this.map.entries().next().value as [string, string];
      this.map.delete(oldestId);
      // Revoke a little later: an <img> may still be showing it.
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
    }
  }
}

const thumbs = new UrlCache(400, (id) => repository.getThumb(id));
const fulls = new UrlCache(12, (id) => repository.getImage(id));

export function forgetImage(id: string) {
  thumbs.forget(id);
  fulls.forget(id);
}

export function clearImageCache() {
  thumbs.clear();
  fulls.clear();
}

function useCachedUrl(cache: UrlCache, id: string | undefined): string | undefined {
  const [url, setUrl] = useState<string | undefined>(() => (id ? cache.peek(id) : undefined));
  useEffect(() => {
    if (!id) {
      setUrl(undefined);
      return;
    }
    const hit = cache.peek(id);
    if (hit) {
      setUrl(hit);
      return;
    }
    let alive = true;
    setUrl(undefined);
    cache.get(id).then((u) => alive && setUrl(u));
    return () => {
      alive = false;
    };
  }, [cache, id]);
  return url;
}

export function useThumbUrl(imageId: string | undefined) {
  return useCachedUrl(thumbs, imageId);
}

export function useImageUrl(imageId: string | undefined) {
  return useCachedUrl(fulls, imageId);
}
