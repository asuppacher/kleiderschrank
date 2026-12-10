import { useEffect, useState } from 'react';
import { repository } from '../../data';
import type { Category } from '../../data/types';
import {
  addCategory,
  childrenTargets,
  deleteCategory,
  deletePlan,
  moveCategory,
  moveTargets,
  renameCategory,
  reorderCategory,
} from '../../domain/categoryService';
import { t } from '../../i18n';
import { mutate, useAppState } from '../../state/store';
import { CategoryPicker } from '../components/CategoryPicker';
import { alertDialog, confirmDialog, promptDialog, toast } from '../components/Dialogs';
import { Header } from '../components/Header';
import { Icon } from '../components/Icon';
import { navigate } from '../router';

type PickerState = {
  title: string;
  selectable: (c: Category) => boolean;
  allowRoot: boolean;
  initialParentId: string | null;
  onPick: (id: string | null) => void;
} | null;

async function guarded(work: () => Promise<void>) {
  try {
    await mutate(work);
  } catch (err) {
    console.error(err);
    await alertDialog({ title: t.errors.generic, message: err instanceof Error ? err.message : String(err) });
  }
}

export function CategoryManager({ categoryId }: { categoryId: string | null }) {
  const { index } = useAppState();
  const [sorting, setSorting] = useState(false);
  const [picker, setPicker] = useState<PickerState>(null);
  const current = index.get(categoryId);
  const id = current?.id ?? null;
  const children = index.childrenOf(id);
  const isLeaf = current ? index.isLeaf(current.id) : false;
  const base = 'settings/categories';
  const parentPath = current?.parentId ? `${base}/${current.parentId}` : base;

  // A deleted category (e.g. after going back) falls back to the overview.
  const missing = !!categoryId && !current;
  useEffect(() => {
    if (missing) navigate(base, { replace: true });
  }, [missing]);
  if (missing) return null;

  const onAdd = async () => {
    const name = await promptDialog({ title: current ? t.categories.addSub : t.categories.add, placeholder: t.categories.newName, confirmLabel: t.common.add });
    if (!name) return;
    if (current && index.directCount(current.id) > 0) {
      const ok = await confirmDialog({
        title: t.categories.itemsMoveOnAddTitle,
        message: t.categories.itemsMoveOnAdd(index.directCount(current.id), current.name, name.trim()),
        confirmLabel: t.common.move,
      });
      if (!ok) return;
    }
    await guarded(async () => {
      await addCategory(repository, name, id);
    });
    toast(t.categories.created);
  };

  const onRename = async () => {
    if (!current) return;
    const name = await promptDialog({ title: t.categories.renameTitle, value: current.name, confirmLabel: t.common.save });
    if (!name || name.trim() === current.name) return;
    await guarded(() => renameCategory(repository, current.id, name));
  };

  const onMove = () => {
    if (!current) return;
    const targets = moveTargets(index, current.id);
    const allowed = new Set(targets.filter((x): x is Category => x !== null).map((c) => c.id));
    setPicker({
      title: t.categories.moveTitle(current.name),
      selectable: (c) => allowed.has(c.id),
      allowRoot: targets.includes(null),
      initialParentId: null,
      onPick: async (targetId) => {
        setPicker(null);
        const itemCount = targetId ? index.directCount(targetId) : 0;
        if (targetId && itemCount > 0) {
          const target = index.get(targetId)!;
          const leaves = index.leavesBelow(current.id);
          if (leaves.length === 1) {
            const ok = await confirmDialog({
              title: t.categories.moveItemsTargetTitle,
              message: t.categories.itemsMoveOnAdd(itemCount, target.name, leaves[0].name),
              confirmLabel: t.common.move,
            });
            if (!ok) return;
            await guarded(() => moveCategory(repository, current.id, targetId, leaves[0].id));
            toast(t.categories.moved);
            return;
          }
          await alertDialog({ title: t.categories.moveItemsTargetTitle, message: t.categories.moveItemsTargetInfo(itemCount, target.name) });
          const leafIds = new Set(leaves.map((l) => l.id));
          setPicker({
            title: t.categories.pickItemsTarget,
            selectable: (c) => leafIds.has(c.id),
            allowRoot: false,
            initialParentId: current.id,
            onPick: async (leafId) => {
              setPicker(null);
              if (!leafId) return;
              await guarded(() => moveCategory(repository, current.id, targetId, leafId));
              toast(t.categories.moved);
            },
          });
          return;
        }
        await guarded(() => moveCategory(repository, current.id, targetId));
        toast(t.categories.moved);
      },
    });
  };

  const onDelete = async () => {
    if (!current) return;
    const plan = deletePlan(index, current.id);
    if (plan.kind === 'empty') {
      const ok = await confirmDialog({ title: t.categories.deleteTitle(current.name), message: t.categories.deleteEmpty, confirmLabel: t.common.delete, danger: true });
      if (!ok) return;
      navigate(parentPath, { replace: true });
      await guarded(() => deleteCategory(repository, current.id));
      toast(t.categories.deleted);
      return;
    }
    if (plan.kind === 'items') {
      const ok = await confirmDialog({ title: t.categories.deleteTitle(current.name), message: t.categories.deleteItemsInfo(plan.count), confirmLabel: t.categories.chooseTarget });
      if (!ok) return;
      setPicker({
        title: t.categories.pickItemsTarget,
        selectable: (c) => c.id !== current.id && index.isLeaf(c.id),
        allowRoot: false,
        initialParentId: current.parentId,
        onPick: async (targetId) => {
          setPicker(null);
          if (!targetId) return;
          const target = index.get(targetId)!;
          const sure = await confirmDialog({
            title: t.categories.deleteTitle(current.name),
            message: t.categories.confirmDeleteMoveItems(plan.count, index.pathLabel(target.id)),
            confirmLabel: t.common.delete,
            danger: true,
          });
          if (!sure) return;
          navigate(parentPath, { replace: true });
          await guarded(() => deleteCategory(repository, current.id, { itemsTargetId: targetId }));
          toast(t.categories.deleted);
        },
      });
      return;
    }
    const ok = await confirmDialog({ title: t.categories.deleteTitle(current.name), message: t.categories.deleteChildrenInfo(plan.childCount, plan.itemCount), confirmLabel: t.categories.chooseTarget });
    if (!ok) return;
    const targets = childrenTargets(index, current.id);
    const allowed = new Set(targets.filter((x): x is Category => x !== null).map((c) => c.id));
    setPicker({
      title: t.categories.pickChildrenTarget,
      selectable: (c) => allowed.has(c.id),
      allowRoot: true,
      initialParentId: null,
      onPick: async (targetId) => {
        setPicker(null);
        const label = targetId ? index.pathLabel(targetId) : t.categories.topLevel;
        const sure = await confirmDialog({
          title: t.categories.deleteTitle(current.name),
          message: t.categories.confirmDeleteMoveChildren(label),
          confirmLabel: t.common.delete,
          danger: true,
        });
        if (!sure) return;
        navigate(parentPath, { replace: true });
        await guarded(() => deleteCategory(repository, current.id, { childrenTargetParentId: targetId }));
        toast(t.categories.deleted);
      },
    });
  };

  return (
    <div className="screen">
      <Header title={current ? current.name : t.categories.title} backTo={current ? parentPath : 'settings'}>
        {children.length > 1 && (
          <button type="button" className="btn small ghost" onClick={() => setSorting((s) => !s)}>
            {sorting ? t.common.done : t.categories.sort}
          </button>
        )}
      </Header>
      <div className="scroll">
        {current && (
          <>
            {current.parentId && <p className="hint" style={{ marginTop: 0 }}>{index.pathLabel(current.id)}</p>}
            <div className="pad action-row">
              <button type="button" className="btn small" onClick={onRename}>
                <Icon name="edit" /> {t.common.rename}
              </button>
              <button type="button" className="btn small" onClick={onMove}>
                <Icon name="folder" /> {t.common.move}
              </button>
              <button type="button" className="btn small danger" onClick={onDelete}>
                <Icon name="trash" /> {t.common.delete}
              </button>
            </div>
          </>
        )}

        {isLeaf && <p className="hint">{t.categories.leafInfo(index.directCount(current!.id))}</p>}

        {children.length > 0 && (
          <>
            <div className="list-title">{current ? t.categories.childCount(children.length) : t.categories.title}</div>
            <div className="list">
              {children.map((c, i) =>
                sorting ? (
                  <div key={c.id} className="row">
                    <span className="grow title">{c.name}</span>
                    <button type="button" className="icon-btn" aria-label="nach oben" disabled={i === 0} style={{ opacity: i === 0 ? 0.25 : 1 }} onClick={() => guarded(() => reorderCategory(repository, c.id, -1))}>
                      <Icon name="up" />
                    </button>
                    <button type="button" className="icon-btn" aria-label="nach unten" disabled={i === children.length - 1} style={{ opacity: i === children.length - 1 ? 0.25 : 1 }} onClick={() => guarded(() => reorderCategory(repository, c.id, 1))}>
                      <Icon name="down" />
                    </button>
                  </div>
                ) : (
                  <button key={c.id} type="button" className="row" onClick={() => navigate(`${base}/${c.id}`)}>
                    <span className="grow">
                      <div className="title">{c.name}</div>
                      <div className="sub">
                        {index.isLeaf(c.id)
                          ? t.categories.itemCount(index.directCount(c.id))
                          : `${t.categories.childCount(index.childrenOf(c.id).length)} · ${t.categories.itemCount(index.totalCount(c.id))}`}
                      </div>
                    </span>
                    <Icon name="chevron" className="chev" />
                  </button>
                ),
              )}
            </div>
          </>
        )}

        <div className="pad" style={{ margin: '16px 0 32px' }}>
          <button type="button" className="btn block" onClick={onAdd}>
            <Icon name="plus" /> {current ? t.categories.addSub : t.categories.add}
          </button>
        </div>
      </div>
      {picker && (
        <CategoryPicker
          title={picker.title}
          selectable={picker.selectable}
          allowRoot={picker.allowRoot}
          initialParentId={picker.initialParentId}
          onPick={picker.onPick}
          onClose={() => setPicker(null)}
        />
      )}
    </div>
  );
}
