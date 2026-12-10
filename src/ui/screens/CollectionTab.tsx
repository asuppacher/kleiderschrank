import { useRef, useState } from 'react';
import type { ItemFilter } from '../../data/types';
import { emptyFilter } from '../../data/types';
import { CollectionScreen } from './CollectionScreen';
import { ItemDetail } from './ItemDetail';
import { ItemEditScreen } from './ItemEditScreen';

/**
 * Routes of the collection tab: "" | "c/<categoryId>" | "item/<id>" | "item/<id>/edit".
 * The grid stays mounted below detail and edit, so its scroll position is kept.
 */
export function CollectionTab({ parts }: { parts: string[] }) {
  const lastCategory = useRef<string | null>(null);
  const [filter, setFilter] = useState<ItemFilter>(emptyFilter);
  const [query, setQuery] = useState('');
  if (parts[0] === 'c') lastCategory.current = parts[1] ?? null;
  if (parts.length === 0) lastCategory.current = null;
  const categoryPath = lastCategory.current ? `c/${lastCategory.current}` : '';
  const itemId = parts[0] === 'item' ? parts[1] : undefined;
  const editing = itemId && parts[2] === 'edit';

  return (
    <>
      <CollectionScreen
        key={lastCategory.current ?? 'root'}
        categoryId={lastCategory.current}
        filter={filter}
        onFilterChange={setFilter}
        query={query}
        onQueryChange={setQuery}
      />
      {itemId && !editing && (
        <div className="layer">
          <ItemDetail key={itemId} itemId={itemId} backTo={categoryPath} editPath={`item/${itemId}/edit`} afterDelete={categoryPath} />
        </div>
      )}
      {itemId && editing && (
        <div className="layer">
          <ItemEditScreen key={itemId} itemId={itemId} backTo={`item/${itemId}`} afterDelete={categoryPath} />
        </div>
      )}
    </>
  );
}
