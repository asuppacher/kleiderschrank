import { useEffect, useMemo, useRef, useState } from 'react';
import { repository } from '../../data';
import type { DiceSlot, DiceTemplate, ItemFilter } from '../../data/types';
import { newId, nowIso } from '../../data/types';
import { candidates, cleanFilter, newSlot, rerollOne, roll, type DiceResult, type SlotProblem } from '../../domain/dice';
import { displayName, listBrands } from '../../domain/itemText';
import { t } from '../../i18n';
import { mutate, useAppState, type AppState } from '../../state/store';
import { confirmDialog, promptDialog, toast } from '../components/Dialogs';
import { DieFace } from '../components/DieFace';
import { FilterSheet } from '../components/FilterSheet';
import { Header } from '../components/Header';
import { Icon } from '../components/Icon';
import { Sheet } from '../components/Sheet';
import { Thumb } from '../components/Thumb';
import { navigate } from '../router';
import { useImageUrl } from '../../images/imageCache';

const ROLL_MS = 950;
const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function summary(filter: ItemFilter, state: AppState): string {
  const { index, colorById, items } = state;
  const parts: string[] = [];
  const includes = Object.entries(filter.categoryMarks).filter(([, m]) => m === 'include').map(([id]) => index.get(id)?.name).filter(Boolean);
  const excludes = Object.entries(filter.categoryMarks).filter(([, m]) => m === 'exclude').map(([id]) => index.get(id)?.name).filter(Boolean);
  if (includes.length) parts.push(includes.join(', ') + (excludes.length ? ` (${t.dice.without(excludes.join(', '))})` : ''));
  if (filter.colorIds.length) parts.push(filter.colorIds.map((id) => colorById.get(id)?.name).filter(Boolean).join(', '));
  if (filter.brandKeys.length) {
    const labels = new Map(listBrands(items).map((b) => [b.key, b.key === '' ? '?' : b.label]));
    parts.push(filter.brandKeys.map((k) => labels.get(k) ?? k).join(', '));
  }
  if (filter.conditions.length === 1) parts.push(filter.conditions[0] === 'vintage' ? t.item.conditionVintage : t.item.conditionNew);
  return parts.length ? parts.join(' · ') : t.dice.everything;
}

function ResultPicture({ imageId, large }: { imageId: string; large: boolean }) {
  const full = useImageUrl(large ? imageId : undefined);
  if (large && full) {
    return <img src={full} alt="" />;
  }
  return <Thumb imageId={imageId} />;
}

function TemplatesSheet({
  templates,
  onClose,
  onLoad,
  slots,
}: {
  templates: DiceTemplate[];
  onClose: () => void;
  onLoad: (template: DiceTemplate) => void;
  slots: DiceSlot[];
}) {
  return (
    <Sheet title={t.dice.manageTemplates} onClose={onClose}>
      {templates.length === 0 && <p className="hint">{t.dice.noTemplates}</p>}
      {templates.map((tpl) => (
        <div key={tpl.id} className="slot-card" style={{ background: 'var(--surface-2)' }}>
          <div className="slot-head">
            <button type="button" className="link-btn label" style={{ color: 'var(--text)', textAlign: 'left', fontWeight: 650 }} onClick={() => onLoad(tpl)}>
              {tpl.name}
            </button>
            <span className="avail">{tpl.slots.length === 1 ? t.dice.slot(1) : `${tpl.slots.length} Plätze`}</span>
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn small"
              onClick={async () => {
                const name = await promptDialog({ title: t.dice.renameTemplate, value: tpl.name });
                if (!name) return;
                await mutate(() => repository.saveDiceTemplate({ ...tpl, name: name.trim(), updatedAt: nowIso() }));
              }}
            >
              {t.common.rename}
            </button>
            <button
              type="button"
              className="btn small"
              onClick={async () => {
                await mutate(() => repository.saveDiceTemplate({ ...tpl, slots: structuredClone(slots), updatedAt: nowIso() }));
                toast(t.dice.overwritten);
              }}
            >
              {t.dice.overwrite}
            </button>
            <button
              type="button"
              className="btn small danger"
              onClick={async () => {
                const ok = await confirmDialog({ title: t.dice.deleteTemplateTitle(tpl.name), confirmLabel: t.common.delete, danger: true });
                if (!ok) return;
                await mutate(() => repository.deleteDiceTemplate(tpl.id));
                toast(t.dice.templateDeleted);
              }}
            >
              {t.common.delete}
            </button>
          </div>
        </div>
      ))}
      <div style={{ height: 8 }} />
    </Sheet>
  );
}

export function DiceScreen() {
  const state = useAppState();
  const { items, index, templates, colors, itemById } = state;
  const [slots, setSlots] = useState<DiceSlot[]>(() => [newSlot()]);
  const [results, setResults] = useState<DiceResult[] | null>(null);
  const [problems, setProblems] = useState<SlotProblem[]>([]);
  const [rolling, setRolling] = useState(false);
  const [face, setFace] = useState(5);
  const [generation, setGeneration] = useState(0);
  const [editingSlot, setEditingSlot] = useState<number | null>(null);
  const [managing, setManaging] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const availability = useMemo(() => slots.map((s) => candidates(s, items, index).length), [slots, items, index]);
  const totalWanted = slots.reduce((n, s) => n + s.count, 0);

  // Forget results whose items were deleted meanwhile.
  useEffect(() => {
    if (results?.some((r) => r.itemId && !itemById.has(r.itemId))) {
      setResults(results.map((r) => (r.itemId && !itemById.has(r.itemId) ? { ...r, itemId: null, held: false } : r)));
    }
  }, [itemById, results]);

  const doRoll = () => {
    if (rolling) return;
    const outcome = roll(slots, items, index, results);
    scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    if (reducedMotion()) {
      setResults(outcome.results);
      setProblems(outcome.problems);
      setGeneration((g) => g + 1);
      return;
    }
    setRolling(true);
    const timer = setInterval(() => setFace(1 + Math.floor(Math.random() * 6)), 90);
    setTimeout(() => {
      clearInterval(timer);
      setFace(1 + Math.floor(Math.random() * 6));
      setResults(outcome.results);
      setProblems(outcome.problems);
      setGeneration((g) => g + 1);
      setRolling(false);
    }, ROLL_MS);
  };

  const updateSlot = (i: number, patch: Partial<DiceSlot>) => {
    setSlots((list) => list.map((s, j) => (j === i ? { ...s, ...patch } : s)));
    setResults(null);
    setProblems([]);
  };

  const loadTemplate = (tpl: DiceTemplate) => {
    const colorIds = new Set(colors.map((c) => c.id));
    setSlots(tpl.slots.map((s) => ({ ...s, id: newId(), filter: cleanFilter(s.filter, index, colorIds) })));
    setResults(null);
    setProblems([]);
    setManaging(false);
    toast(t.dice.loaded(tpl.name));
  };

  const saveTemplate = async () => {
    const name = await promptDialog({ title: t.dice.saveTemplate, placeholder: t.dice.templateNamePlaceholder });
    if (!name) return;
    const now = nowIso();
    await mutate(() => repository.saveDiceTemplate({ id: newId(), name: name.trim(), slots: structuredClone(slots), createdAt: now, updatedAt: now }));
    toast(t.dice.templateSaved);
  };

  const slotNumber = (slotId: string) => slots.findIndex((s) => s.id === slotId) + 1;
  const visibleResults = results ?? [];
  const twoCol = visibleResults.length > 2;
  const single = visibleResults.length === 1;

  if (items.length === 0) {
    return (
      <div className="screen">
        <Header title={t.dice.title} />
        <div className="scroll">
          <div className="dice-stage">
            <DieFace value={5} className="die-idle" />
          </div>
          <p className="empty" style={{ paddingTop: 8 }}>{t.dice.noItems}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="screen">
      <Header title={t.dice.title}>
        <button type="button" className="btn small ghost" onClick={() => setManaging(true)}>
          {t.dice.templates}
        </button>
      </Header>

      {templates.length > 0 && (
        <div className="chips">
          {templates.map((tpl) => (
            <button key={tpl.id} type="button" className="chip" onClick={() => loadTemplate(tpl)}>
              {tpl.name}
            </button>
          ))}
        </div>
      )}

      <div className="scroll" ref={scrollRef}>
        {rolling || !results ? (
          <div className="dice-stage">
            <DieFace key={rolling ? 'rolling' : 'idle'} value={face} className={rolling ? 'die-rolling' : 'die-idle'} />
          </div>
        ) : (
          <div className={'results' + (twoCol ? ' two-col' : '')}>
            {visibleResults.map((r, i) => {
              const item = r.itemId ? itemById.get(r.itemId) : undefined;
              const slotNo = slotNumber(r.slotId);
              const problem = problems.find((p) => p.slotId === r.slotId);
              return (
                <div
                  key={`${r.slotId}#${r.position}#${r.held ? 'held' : generation}`}
                  className={'result-card ' + (single ? 'single' : 'multi') + (r.held ? ' held' : '')}
                  style={{ animationDelay: `${i * 70}ms` }}
                >
                  {slots.length > 1 && <span className="slot-label">{t.dice.slot(slotNo)}</span>}
                  {item ? (
                    <>
                      <button type="button" className="picture" onClick={() => navigate(`dice/item/${item.id}`)} aria-label={displayName(item)}>
                        <ResultPicture imageId={item.imageId} large={single} />
                      </button>
                      <div className="result-meta">
                        <span className="name">{displayName(item)}</span>
                        <button
                          type="button"
                          className={'icon-btn' + (r.held ? ' on' : '')}
                          aria-label={r.held ? t.dice.held : t.dice.hold}
                          aria-pressed={r.held}
                          onClick={() => setResults(visibleResults.map((x, j) => (j === i ? { ...x, held: !x.held } : x)))}
                        >
                          <Icon name={r.held ? 'lock' : 'unlock'} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          aria-label={t.dice.rerollOne}
                          onClick={() => {
                            setResults(rerollOne(visibleResults, i, slots, items, index));
                            setGeneration((g) => g + 1);
                          }}
                        >
                          <Icon name="refresh" />
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="result-empty">
                      {problem?.kind === 'tooFew' ? t.dice.tooFewSlot(problem.available, problem.wanted) : t.dice.emptySlot}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <div className="list-title">{t.dice.selection}</div>
        {slots.map((slot, i) => (
          <div key={slot.id} className="slot-card">
            <div className="slot-head">
              <span className="label">{t.dice.slot(i + 1)}</span>
              <span className="avail">{t.dice.available(availability[i])}</span>
              <div className="stepper" aria-label={t.dice.count}>
                <button type="button" aria-label="weniger" disabled={slot.count <= 1} onClick={() => updateSlot(i, { count: slot.count - 1 })}>
                  <Icon name="minus" />
                </button>
                <span className="n">{slot.count}</span>
                <button type="button" aria-label="mehr" disabled={slot.count >= 12} onClick={() => updateSlot(i, { count: slot.count + 1 })}>
                  <Icon name="plus" />
                </button>
              </div>
              {slots.length > 1 && (
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={t.dice.removeSlot}
                  onClick={() => {
                    setSlots((list) => list.filter((_, j) => j !== i));
                    setResults(null);
                    setProblems([]);
                  }}
                >
                  <Icon name="close" />
                </button>
              )}
            </div>
            <button type="button" className="slot-summary" onClick={() => setEditingSlot(i)}>
              <Icon name="filter" />
              <span>{summary(slot.filter, state)}</span>
              <Icon name="chevron" />
            </button>
          </div>
        ))}
        <div className="pad" style={{ display: 'grid', gap: 10, margin: '4px 0 28px' }}>
          <button
            type="button"
            className="btn block"
            onClick={() => {
              setSlots((list) => [...list, newSlot()]);
              setResults(null);
              setProblems([]);
            }}
          >
            <Icon name="plus" /> {t.dice.addSlot}
          </button>
          <button type="button" className="btn block ghost" onClick={saveTemplate}>
            {t.dice.saveTemplate}
          </button>
        </div>
      </div>

      <div className="bottom-actions">
        <button type="button" className="btn primary block dice-button" onClick={doRoll} disabled={rolling || totalWanted === 0}>
          <Icon name="dice" /> {results ? t.dice.rollAgain : t.dice.roll}
        </button>
      </div>

      {editingSlot !== null && slots[editingSlot] && (
        <FilterSheet
          title={t.dice.filterTitle(editingSlot + 1)}
          filter={slots[editingSlot].filter}
          onChange={(filter) => updateSlot(editingSlot, { filter })}
          baseItems={items}
          showCategories
          onClose={() => setEditingSlot(null)}
        />
      )}
      {managing && <TemplatesSheet templates={templates} slots={slots} onClose={() => setManaging(false)} onLoad={loadTemplate} />}
    </div>
  );
}
