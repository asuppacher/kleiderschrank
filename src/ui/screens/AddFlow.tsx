import { useEffect, useMemo, useRef, useState } from 'react';
import { repository } from '../../data';
import { createItem, draftProblems, emptyDraft, type ItemDraft } from '../../domain/itemService';
import { processImage, type ProcessedImage } from '../../images/processImage';
import { t } from '../../i18n';
import { mutate, useAppState } from '../../state/store';
import { alertDialog, confirmDialog } from '../components/Dialogs';
import { Header } from '../components/Header';
import { Icon } from '../components/Icon';
import { ItemForm } from '../components/ItemForm';
import { navigate } from '../router';

/** Category of the last saved item – preselected for the next one. */
let lastUsedCategoryId: string | null = null;

interface Flow {
  files: File[];
  position: number;
  saved: number;
  finished: boolean;
}

function FilePreview({ file, busy }: { file: File; busy: boolean }) {
  const url = useMemo(() => URL.createObjectURL(file), [file]);
  useEffect(() => () => URL.revokeObjectURL(url), [url]);
  return (
    <div className="picture form-picture">
      <img src={url} alt="" />
      {busy && <div className="spinner" />}
    </div>
  );
}

export function AddFlow() {
  const { index, colors } = useAppState();
  const inputRef = useRef<HTMLInputElement>(null);
  const [flow, setFlow] = useState<Flow | null>(null);
  const [draft, setDraft] = useState<ItemDraft>(() => emptyDraft(lastUsedCategoryId));
  const [showProblems, setShowProblems] = useState(false);
  const [saving, setSaving] = useState(false);
  const processing = useRef(new Map<File, Promise<ProcessedImage>>());
  const scrollRef = useRef<HTMLDivElement>(null);

  const colorIds = useMemo(() => new Set(colors.map((c) => c.id)), [colors]);
  const problems = draftProblems(draft, index, colorIds);
  const file = flow && !flow.finished ? flow.files[flow.position] : undefined;

  const prepare = (f: File | undefined) => {
    if (!f || processing.current.has(f)) return;
    const p = processImage(f);
    p.catch(() => undefined); // errors are reported when saving
    processing.current.set(f, p);
  };

  // Convert the current picture (and the next one) in the background.
  useEffect(() => {
    if (!flow || flow.finished) return;
    prepare(flow.files[flow.position]);
    prepare(flow.files[flow.position + 1]);
  }, [flow]);

  const startWith = (files: File[]) => {
    if (!files.length) return;
    processing.current.clear();
    setFlow({ files, position: 0, saved: 0, finished: false });
    setDraft(emptyDraft(lastUsedCategoryId && index.get(lastUsedCategoryId) ? lastUsedCategoryId : null));
    setShowProblems(false);
  };

  const advance = (savedNow: boolean) => {
    if (!flow) return;
    const done = flow.position + 1 >= flow.files.length;
    processing.current.delete(flow.files[flow.position]);
    setFlow({ ...flow, position: done ? flow.position : flow.position + 1, saved: flow.saved + (savedNow ? 1 : 0), finished: done });
    setDraft((d) => emptyDraft(d.categoryId && index.get(d.categoryId) ? d.categoryId : lastUsedCategoryId));
    setShowProblems(false);
    scrollRef.current?.scrollTo({ top: 0 });
  };

  const save = async () => {
    if (!file) return;
    if (problems.length) {
      setShowProblems(true);
      return;
    }
    setSaving(true);
    try {
      prepare(file);
      const image = await processing.current.get(file)!;
      await mutate(() => createItem(repository, draft, image));
      lastUsedCategoryId = draft.categoryId;
      advance(true);
    } catch (err) {
      console.error(err);
      await alertDialog({ title: t.item.imageError, message: err instanceof Error ? err.message : String(err) });
    } finally {
      setSaving(false);
    }
  };

  const abort = async () => {
    if (!flow) return;
    const ok = await confirmDialog({ title: t.add.abortTitle, message: t.add.abortMessage(flow.saved), confirmLabel: t.add.abortConfirm });
    if (!ok) return;
    setFlow({ ...flow, finished: true });
  };

  const picker = (
    <input
      ref={inputRef}
      type="file"
      accept="image/*"
      multiple
      hidden
      onChange={(e) => {
        const files = Array.from(e.target.files ?? []);
        e.target.value = '';
        startWith(files);
      }}
    />
  );

  if (!flow) {
    return (
      <div className="screen">
        <Header title={t.add.title} />
        <div className="scroll">
          <button type="button" className="pick-area" style={{ width: 'calc(100% - 32px)', background: 'none' }} onClick={() => inputRef.current?.click()}>
            <Icon name="image" className="big-icon" />
            <div>
              <span className="btn primary" style={{ pointerEvents: 'none' }}>
                {t.add.pick}
              </span>
            </div>
            <p>{t.add.pickHint}</p>
          </button>
        </div>
        {picker}
      </div>
    );
  }

  if (flow.finished) {
    return (
      <div className="screen">
        <Header title={t.add.title} />
        <div className="scroll">
          <p className="empty" style={{ fontSize: 18, color: 'var(--text)' }}>
            {flow.saved > 0 ? t.add.doneTitle(flow.saved) : t.add.doneNone}
          </p>
          <div className="pad" style={{ display: 'grid', gap: 10 }}>
            <button
              type="button"
              className="btn primary block"
              onClick={() => {
                setFlow(null);
                navigate(lastUsedCategoryId ? `c/${lastUsedCategoryId}` : '');
              }}
            >
              {t.add.toCollection}
            </button>
            <button type="button" className="btn block" onClick={() => inputRef.current?.click()}>
              {t.add.addMore}
            </button>
          </div>
        </div>
        {picker}
      </div>
    );
  }

  return (
    <div className="screen">
      <Header title={t.add.progress(flow.position + 1, flow.files.length)}>
        <button type="button" className="icon-btn" aria-label={t.common.close} onClick={abort}>
          <Icon name="close" />
        </button>
      </Header>
      <div className="progress" style={{ margin: '0 16px 12px' }}>
        <div style={{ width: `${((flow.position + 1) / flow.files.length) * 100}%` }} />
      </div>
      <div className="scroll" ref={scrollRef}>
        {file && <FilePreview key={flow.position} file={file} busy={saving} />}
        <ItemForm draft={draft} onChange={setDraft} problems={problems} showProblems={showProblems} />
      </div>
      <div className="bottom-actions">
        <button type="button" className="btn" onClick={() => advance(false)} disabled={saving}>
          {t.add.skip}
        </button>
        <button type="button" className="btn primary grow2" onClick={save} disabled={saving}>
          {flow.position + 1 >= flow.files.length ? t.add.saveLast : t.add.saveNext}
        </button>
      </div>
      {picker}
    </div>
  );
}
