import { useRef } from 'react';
import { displayName } from '../../domain/itemText';
import { t } from '../../i18n';
import { useAppState } from '../../state/store';
import { Header } from '../components/Header';
import { navigate } from '../router';
import { ItemEditScreen } from './ItemEditScreen';

/** Routes of the collection tab: "" | "c/<categoryId>" | "item/<id>" | "item/<id>/edit". */
export function CollectionTab({ parts }: { parts: string[] }) {
  const lastCategory = useRef<string | null>(null);
  if (parts[0] === 'c') lastCategory.current = parts[1] ?? null;
  if (parts.length === 0) lastCategory.current = null;
  const back = lastCategory.current ? `c/${lastCategory.current}` : '';

  const { items } = useAppState();
  return (
    <>
      <div className="screen">
        <Header title={t.tabs.collection} />
        <div className="scroll">
          <div className="list">
            {items.map((i) => (
              <button key={i.id} type="button" className="row" onClick={() => navigate(`item/${i.id}/edit`)}>
                <span className="grow title">{displayName(i)}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
      {parts[0] === 'item' && parts[1] && (
        <div className="layer">
          <ItemEditScreen key={parts[1]} itemId={parts[1]} backTo={back} afterDelete={back} />
        </div>
      )}
    </>
  );
}
