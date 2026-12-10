import { useEffect, useMemo, useRef, useState } from 'react';
import { repository } from '../../data';
import { deleteItem, draftFromItem, draftProblems, updateItem, type ItemDraft } from '../../domain/itemService';
import { displayName } from '../../domain/itemText';
import { forgetImage, useImageUrl } from '../../images/imageCache';
import { processImage, type ProcessedImage } from '../../images/processImage';
import { t } from '../../i18n';
import { mutate, useAppState } from '../../state/store';
import { alertDialog, confirmDialog, toast } from '../components/Dialogs';
import { Header } from '../components/Header';
import { Icon } from '../components/Icon';
import { ItemForm } from '../components/ItemForm';
import { goBack, navigate } from '../router';

export function ItemEditScreen({ itemId, backTo, afterDelete }: { itemId: string; backTo: string; afterDelete: string }) {
  const { itemById, index, colors } = useAppState();
  const item = itemById.get(itemId);
  const [draft, setDraft] = useState<ItemDraft | null>(() => (item ? draftFromItem(item) : null));
  const [showProblems, setShowProblems] = useState(false);
  const [busy, setBusy] = useState(false);
  const [newImage, setNewImage] = useState<{ file: File; processed: Promise<ProcessedImage> } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const storedUrl = useImageUrl(item?.imageId);
  const newUrl = useMemo(() => (newImage ? URL.createObjectURL(newImage.file) : undefined), [newImage]);
  useEffect(() => () => (newUrl ? URL.revokeObjectURL(newUrl) : undefined), [newUrl]);
  const colorIds = useMemo(() => new Set(colors.map((c) => c.id)), [colors]);

  if (!item || !draft) {
    return (
      <div className="screen">
        <Header title={t.item.editTitle} backTo={backTo} />
        <p className="empty">{t.item.notFound}</p>
      </div>
    );
  }

  const problems = draftProblems(draft, index, colorIds);

  const save = async () => {
    if (problems.length) {
      setShowProblems(true);
      return;
    }
    setBusy(true);
    try {
      const image = newImage ? await newImage.processed : undefined;
      const oldImageId = item.imageId;
      await mutate(() => updateItem(repository, item.id, draft, image));
      if (image) forgetImage(oldImageId);
      toast(t.item.saved);
      goBack(backTo);
    } catch (err) {
      console.error(err);
      await alertDialog({ title: t.errors.generic, message: err instanceof Error ? err.message : String(err) });
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    const ok = await confirmDialog({
      title: t.item.deleteTitle,
      message: t.item.deleteMessage(displayName(item)),
      confirmLabel: t.common.delete,
      danger: true,
    });
    if (!ok) return;
    navigate(afterDelete, { replace: true });
    await mutate(() => deleteItem(repository, item.id));
    forgetImage(item.imageId);
    toast(t.item.deleted);
  };

  return (
    <div className="screen">
      <Header title={t.item.editTitle} backTo={backTo} />
      <div className="scroll">
        <div className="picture form-picture">
          {(newUrl ?? storedUrl) && <img src={newUrl ?? storedUrl} alt="" />}
          {busy && <div className="spinner" />}
          <button type="button" className="btn small replace" onClick={() => inputRef.current?.click()}>
            <Icon name="image" /> {t.item.replaceImage}
          </button>
        </div>
        <ItemForm draft={draft} onChange={setDraft} problems={problems} showProblems={showProblems} />
      </div>
      <div className="bottom-actions">
        <button type="button" className="btn danger" onClick={remove} disabled={busy}>
          <Icon name="trash" /> {t.common.delete}
        </button>
        <button type="button" className="btn primary grow2" onClick={save} disabled={busy}>
          {t.common.save}
        </button>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f) return;
          const processed = processImage(f);
          processed.catch(() => undefined);
          setNewImage({ file: f, processed });
        }}
      />
    </div>
  );
}
