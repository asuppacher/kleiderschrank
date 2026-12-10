import { DiceScreen } from './DiceScreen';
import { ItemDetail } from './ItemDetail';
import { ItemEditScreen } from './ItemEditScreen';

/** Routes of the dice tab: "dice" | "dice/item/<id>" | "dice/item/<id>/edit". Results stay below. */
export function DiceTab({ parts }: { parts: string[] }) {
  const itemId = parts[1] === 'item' ? parts[2] : undefined;
  const editing = itemId && parts[3] === 'edit';
  return (
    <>
      <DiceScreen />
      {itemId && !editing && (
        <div className="layer">
          <ItemDetail key={itemId} itemId={itemId} backTo="dice" editPath={`dice/item/${itemId}/edit`} afterDelete="dice" />
        </div>
      )}
      {itemId && editing && (
        <div className="layer">
          <ItemEditScreen key={itemId} itemId={itemId} backTo={`dice/item/${itemId}`} afterDelete="dice" />
        </div>
      )}
    </>
  );
}
